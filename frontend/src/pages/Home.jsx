import { ArrowRight, Phone } from "lucide-react";
import { Link } from "react-router";
import { HELPLINES } from "../../../shared/helplines.js";
import { useTitle } from "../components/ui.jsx";
import { useApp } from "../lib/AppState.jsx";
import { LAWS } from "../lib/laws.js";
import { load } from "../lib/storage.js";

export default function Home() {
  const { safety, setSosOpen } = useApp();
  useTitle();
  const count = safety.contacts.length;
  const lastBmi = load("bmi", [])[0]?.bmi;

  const tools = [
    {
      to: "/safety",
      title: "Safety",
      text: "Choose who hears from you in an emergency, and what your message says.",
      status: count ? `${count} ${count === 1 ? "contact" : "contacts"} ready` : "No contacts yet",
    },
    {
      to: "/rights",
      title: "Your rights",
      text: "Indian laws on home, work, property and police, in plain language.",
      status: `${LAWS.length} laws explained`,
    },
    {
      to: "/breast-health",
      title: "Breast health",
      text: "A guided self-check, and a look at how AI reads an ultrasound.",
      status: "5-step guide",
    },
    {
      to: "/bmi",
      title: "BMI",
      text: "See your number change as you move the sliders, with Asian cut-offs.",
      status: lastBmi ? `Last saved ${lastBmi}` : "Takes 10 seconds",
    },
  ];

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-text">
            <h1>Help is one tap away.</h1>
            <p>
              Press SOS to call 112 and send your location to the people you trust.
              You don't need an account, and nothing is sent until the countdown ends.
            </p>
            <Link to="/safety" className="btn on-dark">
              {count ? "Edit my contacts" : "Add my contacts"} <ArrowRight />
            </Link>
          </div>
          <div className="sos-stage">
            <button className="sos-button" onClick={() => setSosOpen(true)} aria-label="SOS. Start an emergency alert">
              SOS
            </button>
          </div>
        </div>
      </section>

      <section className="wrap home-section">
        <h2>Who to call</h2>
        <div className="helplines">
          {HELPLINES.slice(0, 4).map(({ number, name, detail }) => (
            <a key={number} href={`tel:${number}`} className="helpline">
              <strong>{number}</strong>
              <span><b>{name}</b>{detail}</span>
              <Phone aria-hidden="true" />
            </a>
          ))}
        </div>
        <Link to="/rights#helplines" className="text-link">All helplines <ArrowRight /></Link>
      </section>

      <section className="wrap home-section">
        <h2>Be ready before you need it</h2>
        <div className="tools">
          {tools.map(({ to, title, text, status }) => (
            <Link key={to} to={to} className="tool">
              <h3>{title} <ArrowRight aria-hidden="true" /></h3>
              <p>{text}</p>
              <small>{status}</small>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
