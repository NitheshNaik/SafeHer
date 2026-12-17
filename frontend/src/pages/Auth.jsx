import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { Field, Page, Problem } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { useApp } from "../lib/AppState.jsx";

/** Runs a form's request, tracking progress and the error to show. */
function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setProblem("");
    try {
      await action(form);
    } catch (error) {
      setProblem(error.message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, problem, submit };
}

function Unavailable({ children }) {
  return <p className="note">{children} Everything else on SafeHer works without one.</p>;
}

const email = { label: "Email", name: "email", type: "email", autoComplete: "email", required: true };
const newPassword = {
  name: "password", type: "password", autoComplete: "new-password", required: true, minLength: 8, maxLength: 72,
  hint: "At least 8 characters.",
};

export function SignIn() {
  const { user, features, signIn, notify } = useApp();
  const { busy, problem, submit } = useSubmit(async (form) => {
    const data = await api("/auth/login", { method: "POST", body: form });
    signIn(data);
    notify(`Welcome back, ${data.user.name}.`);
  });
  if (user) return <Navigate to="/safety" replace />;

  return (
    <Page narrow title="Sign in" intro="Your contacts and SOS message, on any device.">
      {features?.accounts === false && <Unavailable>Accounts aren't set up on this site yet.</Unavailable>}
      <form className="card" onSubmit={submit}>
        <Field {...email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Problem>{problem}</Problem>
        <button className="btn big wide" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
        <p className="form-foot">
          <Link to="/forgot-password">Forgot password?</Link>
          <span>New here? <Link to="/signup">Create an account</Link></span>
        </p>
      </form>
    </Page>
  );
}

export function SignUp() {
  const { user, features, signIn, notify } = useApp();
  const { busy, problem, submit } = useSubmit(async (form) => {
    const data = await api("/auth/signup", { method: "POST", body: form });
    signIn(data);
    notify(`Welcome, ${data.user.name}. Your account is ready.`);
  });
  if (user) return <Navigate to="/safety" replace />;

  return (
    <Page narrow title="Create an account" intro="Optional. It keeps your emergency contacts in sync across devices.">
      {features?.accounts === false && <Unavailable>Accounts aren't set up on this site yet.</Unavailable>}
      <form className="card" onSubmit={submit}>
        <Field label="Name" name="name" autoComplete="name" maxLength={60} required />
        <Field {...email} />
        <Field label="Password" {...newPassword} />
        <Problem>{problem}</Problem>
        <button className="btn big wide" disabled={busy}>{busy ? "Creating account" : "Create account"}</button>
        <p className="form-foot"><span>Already have an account? <Link to="/login">Sign in</Link></span></p>
      </form>
    </Page>
  );
}

export function ForgotPassword() {
  const { features } = useApp();
  const [sentTo, setSentTo] = useState("");
  const { busy, problem, submit } = useSubmit(async (form) => {
    await api("/auth/forgot-password", { method: "POST", body: form });
    setSentTo(form.email);
  });

  return (
    <Page narrow title="Reset your password" intro={sentTo ? null : "We'll email you a link to choose a new one."}>
      {features?.passwordReset === false && (
        <p className="note">Password reset emails aren't set up on this site yet.</p>
      )}
      {sentTo ? (
        <div className="card" role="status">
          <p>If {sentTo} has an account, a reset link is on its way. It works for one hour.</p>
          <p className="muted">Nothing there? Check your spam folder.</p>
        </div>
      ) : (
        <form className="card" onSubmit={submit}>
          <Field {...email} />
          <Problem>{problem}</Problem>
          <button className="btn big wide" disabled={busy}>{busy ? "Sending" : "Send reset link"}</button>
          <p className="form-foot"><Link to="/login">Back to sign in</Link></p>
        </form>
      )}
    </Page>
  );
}

export function ResetPassword() {
  const { signIn, notify } = useApp();
  const navigate = useNavigate();
  // The token sits after the #, so it never reaches server logs.
  const [token] = useState(() => window.location.hash.slice(1));
  const { busy, problem, submit } = useSubmit(async (form) => {
    const data = await api("/auth/reset-password", { method: "POST", body: { token, password: form.password } });
    signIn(data);
    notify("Password changed. You're signed in.");
    navigate("/safety", { replace: true });
  });

  return (
    <Page narrow title="Choose a new password">
      {token ? (
        <form className="card" onSubmit={submit}>
          <Field label="New password" {...newPassword} />
          <Problem>{problem}</Problem>
          <button className="btn big wide" disabled={busy}>{busy ? "Saving" : "Save password"}</button>
        </form>
      ) : (
        <div className="card">
          <p>This page only works from the link in your email. <Link to="/forgot-password">Request a new link</Link>.</p>
        </div>
      )}
    </Page>
  );
}
