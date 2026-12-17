import { DoorOpen, Menu, Moon, Sun, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useApp } from "../lib/AppState.jsx";

const LINKS = [
  ["/safety", "Safety"],
  ["/rights", "Rights"],
  ["/breast-health", "Breast health"],
  ["/bmi", "BMI"],
  ["/about", "About"],
];

function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  const next = theme === "dark" ? "light" : "dark";
  const toggle = () => {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("safeher.theme", next);
    } catch {
      // Storage is blocked. The theme still applies for this visit.
    }
  };
  return (
    <button className="icon-btn" onClick={toggle} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </button>
  );
}

// Replaces this page, so the back button doesn't return straight to it.
const quickExit = () => window.location.replace("https://www.google.com/search?q=weather+today");

export default function Header() {
  const { user, setSosOpen } = useApp();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link to="/" className="brand">
          <img src="/icon.svg" alt="" width="32" height="32" />
          SafeHer
        </Link>
        <nav id="menu" className={open ? "nav open" : "nav"} aria-label="Main">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to}>{label}</NavLink>
          ))}
          <NavLink to={user ? "/profile" : "/login"} className="nav-account">
            <UserRound /> {user ? user.name.split(" ")[0] : "Sign in"}
          </NavLink>
        </nav>
        <div className="header-tools">
          <ThemeToggle />
          <button className="exit-btn" onClick={quickExit} title="Leave this site now and open a weather search">
            <DoorOpen /> <span>Quick exit</span>
          </button>
          <button className="sos-pill" onClick={() => setSosOpen(true)}>SOS</button>
          <button
            className="icon-btn menu-btn"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
