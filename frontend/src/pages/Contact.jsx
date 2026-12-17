import { useState } from "react";
import { Field, Page, Problem } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { useApp } from "../lib/AppState.jsx";

export default function Contact() {
  const { user, features } = useApp();
  const [state, setState] = useState({ status: "idle" });

  const submit = async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setState({ status: "busy" });
    try {
      await api("/contact", { method: "POST", body });
      setState({ status: "sent" });
    } catch (error) {
      setState({ status: "error", text: error.message });
    }
  };

  return (
    <Page narrow title="Contact" intro="Found a mistake, or have an idea? Send a note to the person who built SafeHer.">
      <p className="note">
        This inbox isn't watched around the clock. If you need help now, call <a href="tel:112">112</a> or{" "}
        <a href="tel:181">181</a>.
      </p>
      {state.status === "sent" ? (
        <div className="card" role="status">
          <h2>Message sent</h2>
          <p>Thank you for writing.</p>
          <button className="btn quiet" onClick={() => setState({ status: "idle" })}>Send another</button>
        </div>
      ) : features?.contactForm === false ? (
        <div className="card">
          <p>
            The contact form isn't set up on this site yet. You can{" "}
            <a href="https://github.com/NitheshNaik/SafeHer/issues" target="_blank" rel="noreferrer">
              open an issue on GitHub
            </a>{" "}
            instead.
          </p>
        </div>
      ) : (
        <form className="card" onSubmit={submit} key={user?.email}>
          <Field label="Name" name="name" autoComplete="name" defaultValue={user?.name} maxLength={60} required />
          <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={user?.email} required />
          <Field label="Message" as="textarea" name="message" rows="6" maxLength={2000} required />
          <Problem>{state.status === "error" && state.text}</Problem>
          <button className="btn big wide" disabled={state.status === "busy"}>
            {state.status === "busy" ? "Sending" : "Send message"}
          </button>
        </form>
      )}
    </Page>
  );
}
