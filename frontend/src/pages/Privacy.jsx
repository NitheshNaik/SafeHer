import { Link } from "react-router";
import { Page } from "../components/ui.jsx";

export default function Privacy() {
  return (
    <Page narrow title="Privacy and terms">
      <div className="prose">
        <h2>On your device</h2>
        <p>
          Your emergency contacts, SOS message, saved BMI results and theme are kept in this browser. Clearing your
          browser data removes them. There are no ads or analytics.
        </p>

        <h2>If you create an account</h2>
        <p>
          We store your name, email, a scrambled (hashed) password, your emergency contacts and your SOS message. One
          cookie keeps you signed in for three days. You can delete all of this from <Link to="/profile">your account</Link>.
          Please only add contacts who are happy to be listed.
        </p>

        <h2>When you press SOS</h2>
        <p>
          Your browser asks before sharing your location. The location goes into a message that you send from your own
          phone. If you're signed in and automatic texts are on, we also pass the message and your contacts' numbers to
          Twilio to deliver. We don't keep your location.
        </p>

        <h2>The assistant</h2>
        <p>
          When AI answers are on, your question is sent to Google's Gemini to write a reply. SafeHer doesn't save the
          conversation. Please leave out names and other private details.
        </p>

        <h2>The ultrasound demo</h2>
        <p>Images are read inside your browser. They are never uploaded.</p>

        <h2>The contact form</h2>
        <p>We keep your name, email and message so we can reply.</p>

        <h2>Terms of use</h2>
        <p>
          SafeHer gives general information, not medical or legal advice, and it isn't an emergency service. Messages and
          location can fail, so always call <a href="tel:112">112</a> in an emergency. The site is provided as it is,
          without any guarantee.
        </p>
      </div>
    </Page>
  );
}
