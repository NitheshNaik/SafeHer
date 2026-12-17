import { Link } from "react-router";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <p>
          In an emergency call <a href="tel:112">112</a>. Women's helpline <a href="tel:181">181</a>.
        </p>
        <nav aria-label="Footer">
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy and terms</Link>
          <a href="https://www.linkedin.com/in/nithesh-naik-a75621291/" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="https://github.com/NitheshNaik/SafeHer" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
      </div>
    </footer>
  );
}
