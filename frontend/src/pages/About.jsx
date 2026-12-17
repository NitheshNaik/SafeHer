import { Link } from "react-router";
import { Page } from "../components/ui.jsx";

export default function About() {
  return (
    <Page narrow title="About SafeHer" intro="One place for the things women in India are often left to work out alone: who to call, what the law says, and what to look out for.">
      <div className="prose">
        <h2>What guides it</h2>
        <p>
          <b>It works before you sign up.</b> Nobody should meet a login screen in an emergency. SOS, helplines, rights
          and health tools are open to everyone, and an account only adds syncing.
        </p>
        <p>
          <b>It keeps your information close.</b> Contacts stay on your device unless you create an account. Ultrasound
          images are read in your browser and never uploaded.
        </p>
        <p>
          <b>It says what it can't do.</b> The ultrasound model shows its error rate next to its answer, and the SOS
          screen tells you when it couldn't find your location or reach someone.
        </p>

        <h2>How it's built</h2>
        <p>
          The site is React with a small Express API and MongoDB. The ultrasound demo is a neural network trained in
          PyTorch and run by about a hundred lines of plain JavaScript. The assistant uses Google's Gemini, with
          built-in answers for when it isn't available.
        </p>
        <p>
          The code is on{" "}
          <a href="https://github.com/NitheshNaik/SafeHer" target="_blank" rel="noreferrer">GitHub</a>. It was built by{" "}
          <a href="https://www.linkedin.com/in/nithesh-naik-a75621291/" target="_blank" rel="noreferrer">Nithesh Naik</a>.
        </p>

        <h2>Where it stops</h2>
        <p>
          SafeHer is a personal project, not an emergency service. It can't replace the police, a doctor or a
          lawyer. If you are in danger, call <a href="tel:112">112</a>. To report a mistake, <Link to="/contact">get in touch</Link>.
        </p>
      </div>
    </Page>
  );
}
