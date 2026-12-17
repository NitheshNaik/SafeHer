import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router";
import Assistant from "./components/Assistant.jsx";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import SosDialog from "./components/SosDialog.jsx";
import Toast from "./components/Toast.jsx";
import { useApp } from "./lib/AppState.jsx";
import About from "./pages/About.jsx";
import { ForgotPassword, ResetPassword, SignIn, SignUp } from "./pages/Auth.jsx";
import Bmi from "./pages/Bmi.jsx";
import BreastHealth from "./pages/BreastHealth.jsx";
import Contact from "./pages/Contact.jsx";
import Home from "./pages/Home.jsx";
import NotFound from "./pages/NotFound.jsx";
import Privacy from "./pages/Privacy.jsx";
import Profile from "./pages/Profile.jsx";
import Rights from "./pages/Rights.jsx";
import Safety from "./pages/Safety.jsx";

export default function App() {
  const { pathname } = useLocation();
  const { sosOpen, setSosOpen } = useApp();

  // Braces matter: newer browsers return a promise here, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" key={pathname} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/safety" element={<Safety />} />
          <Route path="/rights" element={<Rights />} />
          <Route path="/breast-health" element={<BreastHealth />} />
          <Route path="/bmi" element={<Bmi />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/login" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/profile" element={<Profile />} />
          {/* Addresses from the first version of the site. */}
          <Route path="/cancer" element={<Navigate to="/breast-health" replace />} />
          <Route path="/legal" element={<Navigate to="/rights" replace />} />
          <Route path="/forgot" element={<Navigate to="/forgot-password" replace />} />
          <Route path="/services" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <Assistant />
      {sosOpen && <SosDialog onClose={() => setSosOpen(false)} />}
      <Toast />
    </>
  );
}
