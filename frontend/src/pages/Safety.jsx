import { Trash2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  composeAlert, DEFAULT_MESSAGE, LOCATION_TAG, MAX_CONTACTS, MAX_MESSAGE, normalisePhone,
} from "../../../shared/sos.js";
import { Field, Page, Problem } from "../components/ui.jsx";
import { useApp } from "../lib/AppState.jsx";

const EXAMPLE_PLACE = { lat: 12.9716, lng: 77.5946 };

function Contacts() {
  const { safety, saveSafety, notify } = useApp();
  const { contacts } = safety;
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [problem, setProblem] = useState("");

  const add = (event) => {
    event.preventDefault();
    const number = normalisePhone(phone);
    if (!name.trim()) return setProblem("Enter a name.");
    if (!number) return setProblem("Enter a 10-digit mobile number, or a full number starting with +.");
    if (contacts.some((c) => c.phone === number)) return setProblem("You've already saved that number.");
    saveSafety({ ...safety, contacts: [...contacts, { name: name.trim(), phone: number }] });
    notify(`${name.trim()} added.`);
    setName("");
    setPhone("");
    setProblem("");
  };

  const remove = (contact) => {
    saveSafety({ ...safety, contacts: contacts.filter((c) => c.phone !== contact.phone) });
    notify(`${contact.name} removed.`);
  };

  return (
    <section className="card">
      <div className="card-head">
        <h2>Emergency contacts</h2>
        <span className="count">{contacts.length} of {MAX_CONTACTS}</span>
      </div>
      {contacts.length > 0 ? (
        <ul className="contacts">
          {contacts.map((contact) => (
            <li key={contact.phone}>
              <span className="avatar" aria-hidden="true">{contact.name[0].toUpperCase()}</span>
              <span><strong>{contact.name}</strong>{contact.phone}</span>
              <button className="icon-btn" onClick={() => remove(contact)} aria-label={`Remove ${contact.name}`}>
                <Trash2 />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">Add someone who usually answers their phone. They'll be one tap away when you press SOS.</p>
      )}

      {contacts.length < MAX_CONTACTS ? (
        <form onSubmit={add} className="add-contact" noValidate>
          <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="off" />
          <Field label="Mobile number" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" />
          <button className="btn"><UserPlus /> Add contact</button>
          <Problem>{problem}</Problem>
        </form>
      ) : (
        <p className="empty">You've reached {MAX_CONTACTS} contacts. Remove one to add another.</p>
      )}
    </section>
  );
}

function Message() {
  const { safety, saveSafety, notify } = useApp();
  const [draft, setDraft] = useState(safety.message);
  useEffect(() => setDraft(safety.message), [safety.message]);
  const changed = draft.trim() !== safety.message;

  const save = (event) => {
    event.preventDefault();
    saveSafety({ ...safety, message: draft.trim() || DEFAULT_MESSAGE });
    notify("Message saved.");
  };

  return (
    <section className="card">
      <div className="card-head"><h2>Your message</h2></div>
      <form onSubmit={save}>
        <Field
          label="What SOS sends"
          as="textarea"
          rows="4"
          value={draft}
          maxLength={MAX_MESSAGE}
          onChange={(e) => setDraft(e.target.value)}
          hint={`${LOCATION_TAG} becomes a map link to where you are. If you leave it out, we add the link at the end.`}
        />
        <div className="row">
          <button className="btn" disabled={!changed}>Save message</button>
          {draft !== DEFAULT_MESSAGE && (
            <button type="button" className="btn quiet" onClick={() => setDraft(DEFAULT_MESSAGE)}>Use the default</button>
          )}
        </div>
      </form>
      <h3 className="preview-title">How it will look</h3>
      <p className="sms">{composeAlert(draft, EXAMPLE_PLACE)}</p>
    </section>
  );
}

export default function Safety() {
  const { user, features, setSosOpen } = useApp();
  return (
    <Page title="Safety" intro="Set this up once. SOS will use it from any page.">
      <div className="columns">
        <Contacts />
        <Message />
      </div>
      <section className="card slim">
        <p>
          {user ? (
            features?.sms
              ? "Saved to your account. When you press SOS, we also text your contacts for you."
              : "Saved to your account, so it's here on any device you sign in to."
          ) : (
            <>
              Saved on this device only.
              {features?.accounts && <> <Link to="/signup">Create an account</Link> to keep it across devices.</>}
            </>
          )}
        </p>
        <button className="btn quiet" onClick={() => setSosOpen(true)}>Open SOS</button>
      </section>
    </Page>
  );
}
