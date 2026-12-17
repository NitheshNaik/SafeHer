import { CircleCheck, Copy, LoaderCircle, MapPin, MapPinOff, MessageSquare, Phone, Share2, TriangleAlert, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { composeAlert, mapsLink } from "../../../shared/sos.js";
import { api } from "../lib/api.js";
import { useApp } from "../lib/AppState.jsx";
import { isIos, smsLink, whatsappLink } from "../lib/links.js";

const COUNTDOWN = 3;
const LOCATION_WAIT = 9000;

/** Finds the visitor. Gives up waiting after a while, but still accepts a late answer. */
function useLocationFix() {
  const [fix, setFix] = useState({ status: "finding", location: null });
  useEffect(() => {
    let active = true;
    const fail = () => active && setFix((now) => (now.location ? now : { status: "failed", location: null }));
    if (!navigator.geolocation) return void fail();
    // A permission prompt that is never answered doesn't trigger the browser's own timeout.
    const timer = setTimeout(fail, LOCATION_WAIT);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        active &&
        setFix({
          status: "found",
          location: { lat: coords.latitude, lng: coords.longitude },
          accuracy: Math.round(coords.accuracy),
        }),
      fail,
      { enableHighAccuracy: true, timeout: LOCATION_WAIT - 1000, maximumAge: 30000 },
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);
  return fix;
}

function Countdown({ onDone, onCancel }) {
  const [left, setLeft] = useState(COUNTDOWN);
  useEffect(() => {
    if (left === 0) return onDone();
    navigator.vibrate?.(80);
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, onDone]);

  return (
    <div className="countdown">
      <div className="countdown-dial">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" />
          <circle cx="60" cy="60" r="54" pathLength="1" className="countdown-ring" />
        </svg>
        <strong aria-live="assertive">{left || ""}</strong>
      </div>
      <h2>Getting your alert ready</h2>
      <button className="btn big wide" onClick={onCancel} autoFocus>Cancel</button>
    </div>
  );
}

export default function SosDialog({ onClose }) {
  const { safety, features, user, notify } = useApp();
  const { contacts, message } = safety;
  const dialog = useRef(null);
  const asked = useRef(false);
  const [ready, setReady] = useState(false);
  const [texts, setTexts] = useState(null);
  // Stable, so the countdown doesn't restart when the location arrives.
  const finishCountdown = useCallback(() => setReady(true), []);
  const { status, location, accuracy } = useLocationFix();

  const alert = composeAlert(message, location);
  const ios = isIos();
  const autoText = Boolean(user && features?.sms && contacts.length);

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);

  // Signed-in visitors get automatic texts, where the site has SMS set up.
  useEffect(() => {
    if (!ready || !autoText || status === "finding" || asked.current) return;
    asked.current = true;
    setTexts({ state: "sending" });
    api("/sos", { method: "POST", body: location ?? {} })
      .then((data) => setTexts({ state: "sent", ...data }))
      .catch(() => setTexts({ state: "failed" }));
  }, [ready, autoText, status, location]);

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "I need help", text: alert });
      else {
        await navigator.clipboard.writeText(alert);
        notify("Message copied.");
      }
    } catch (error) {
      if (error.name !== "AbortError") notify("That didn't work. Select the message and copy it instead.", "warn");
    }
  };

  return (
    <dialog ref={dialog} className="sos-dialog" aria-label="Emergency alert" onCancel={onClose}>
      {!ready ? (
        <Countdown onDone={finishCountdown} onCancel={onClose} />
      ) : (
        <div className="sos-ready">
          <div className="sos-top">
            <h2>Get help now</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
          </div>

          <a className="btn sos big wide" href="tel:112"><Phone /> Call 112</a>

          <p className={`sos-status ${status}`} role="status">
            {status === "finding" && <><LoaderCircle className="spin" /> Finding your location</>}
            {status === "found" && (
              <>
                <MapPin />
                <span>
                  Location found, within about {accuracy} m.{" "}
                  <a href={mapsLink(location)} target="_blank" rel="noreferrer">See it on a map</a>
                </span>
              </>
            )}
            {status === "failed" && (
              <><MapPinOff /> We couldn't get your location. Say where you are when you call or text.</>
            )}
          </p>

          {texts && (
            <p className={`sos-status ${texts.state === "sent" ? "found" : texts.state}`} role="status">
              {texts.state === "sending" && <><LoaderCircle className="spin" /> Texting your contacts</>}
              {texts.state === "sent" && (
                <>
                  <CircleCheck />
                  <span>
                    Texted {texts.sent.join(", ")}.
                    {texts.failed.length > 0 && ` Couldn't reach ${texts.failed.join(", ")}. Message them below.`}
                  </span>
                </>
              )}
              {texts.state === "failed" && (
                <><TriangleAlert /> Automatic texts didn't go through. Message your contacts below.</>
              )}
            </p>
          )}

          {contacts.length > 0 ? (
            <>
              <a className="btn big wide" href={smsLink(contacts.map((c) => c.phone), alert, ios)}>
                <MessageSquare /> Text {contacts.length === 1 ? contacts[0].name : `all ${contacts.length} contacts`}
              </a>
              <ul className="sos-contacts">
                {contacts.map(({ name, phone }) => (
                  <li key={phone}>
                    <strong>{name}</strong>
                    <a href={`tel:${phone}`}>Call</a>
                    <a href={smsLink([phone], alert, ios)}>Text</a>
                    <a href={whatsappLink(phone, alert)} target="_blank" rel="noreferrer">WhatsApp</a>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="sos-empty">
              You haven't saved any contacts yet. Share your message another way, or{" "}
              <Link to="/safety" onClick={onClose}>add contacts</Link> for next time.
            </p>
          )}

          <button className="btn quiet wide" onClick={share}>
            {navigator.share ? <><Share2 /> Share another way</> : <><Copy /> Copy message</>}
          </button>
          <p className="sos-preview">{alert}</p>
        </div>
      )}
    </dialog>
  );
}
