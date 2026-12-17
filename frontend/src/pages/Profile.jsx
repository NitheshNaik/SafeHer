import { useState } from "react";
import { Link, Navigate } from "react-router";
import { Field, Page, Problem } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { useApp } from "../lib/AppState.jsx";

export default function Profile() {
  const { user, safety, signOut, notify } = useApp();
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  if (user === undefined) return <Page narrow title="Your account"><p role="status">Loading your account</p></Page>;
  if (user === null) return <Navigate to="/login" replace />;

  const leave = async () => {
    try {
      await signOut();
      notify("Signed out. Your contacts were cleared from this device.");
    } catch (error) {
      notify(error.message, "warn");
    }
  };

  const remove = async (event) => {
    event.preventDefault();
    setBusy(true);
    setProblem("");
    try {
      await api("/auth/me", { method: "DELETE", body: { password: new FormData(event.currentTarget).get("password") } });
      await signOut();
      notify("Your account and its data have been deleted.");
    } catch (error) {
      setProblem(error.message);
      setBusy(false);
    }
  };

  return (
    <Page narrow title="Your account">
      <section className="card">
        <dl className="facts">
          <dt>Name</dt><dd>{user.name}</dd>
          <dt>Email</dt><dd>{user.email}</dd>
          <dt>Emergency contacts</dt><dd>{safety.contacts.length} saved. <Link to="/safety">Edit</Link></dd>
        </dl>
        <button className="btn" onClick={leave}>Sign out</button>
      </section>
      <details className="law">
        <summary><b>Delete my account</b></summary>
        <form className="law-body" onSubmit={remove}>
          <p>This permanently deletes your account, contacts and message. You can't undo it.</p>
          <Field label="Confirm your password" name="password" type="password" autoComplete="current-password" required />
          <Problem>{problem}</Problem>
          <button className="btn danger" disabled={busy}>{busy ? "Deleting" : "Delete account"}</button>
        </form>
      </details>
    </Page>
  );
}
