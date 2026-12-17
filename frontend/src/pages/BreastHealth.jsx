import { ArrowLeft, ArrowRight, Check, Stethoscope } from "lucide-react";
import { useState } from "react";
import UltrasoundDemo from "../components/UltrasoundDemo.jsx";
import { Page } from "../components/ui.jsx";

const STEPS = [
  {
    title: "Pick your day",
    text: "A few days after your period ends is best, because your breasts are less tender and lumpy. If you don't have periods, choose the same date every month.",
    tip: "The aim is to learn what's normal for you, so you notice when something changes.",
  },
  {
    title: "Look in the mirror, arms down",
    text: "Stand with your shoulders straight and your arms by your sides. Look at the size, shape and colour of each breast, and at your nipples.",
    tip: "It's common for one breast to be a little bigger than the other.",
  },
  {
    title: "Look again, arms up",
    text: "Raise your arms, then press your hands on your hips to tighten your chest. Look for dimples, puckering, or a nipple that has started to turn inwards.",
    tip: "Turn slightly from side to side so you can see all the way round.",
  },
  {
    title: "Feel while lying down",
    text: "Use your right hand for your left breast, then swap. With the pads of your three middle fingers, make small circles. Press lightly, then medium, then firmly.",
    tip: "Cover everything from your collarbone to below your breast, and from your armpit to the middle of your chest.",
  },
  {
    title: "Feel while sitting or standing",
    text: "Repeat the same circles, including your armpits. Many people find this easiest in the shower, when skin is wet and slippery.",
    tip: "Done. Make a note of anything new so you can compare next month.",
  },
];

const CHANGES = [
  "A new lump or thick area",
  "A change in size or shape",
  "Dimpled or puckered skin",
  "Redness, a rash or crusting",
  "A nipple turning inwards",
  "Fluid from a nipple",
  "A lump in the armpit",
  "Pain that won't go away",
];

function Guide() {
  const [step, setStep] = useState(0);
  const { title, text, tip } = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <section className="card guide">
      <ol className="steps" aria-label="Steps">
        {STEPS.map((item, i) => (
          <li key={item.title}>
            <button
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${item.title}`}
              className={i < step ? "done" : ""}
            >
              {i < step ? <Check /> : i + 1}
            </button>
          </li>
        ))}
      </ol>
      <div className="guide-body" key={step} aria-live="polite">
        <h2>{title}</h2>
        <p>{text}</p>
        <p className="tip">{tip}</p>
      </div>
      <div className="row">
        <button className="btn quiet" onClick={() => setStep(step - 1)} disabled={step === 0}><ArrowLeft /> Back</button>
        <button className="btn" onClick={() => setStep(last ? 0 : step + 1)}>
          {last ? "Start again" : <>Next <ArrowRight /></>}
        </button>
      </div>
    </section>
  );
}

function Checklist() {
  const [picked, setPicked] = useState([]);
  const toggle = (item) =>
    setPicked((now) => (now.includes(item) ? now.filter((other) => other !== item) : [...now, item]));
  return (
    <section className="card">
      <div className="card-head"><h2>Have you noticed any of these?</h2></div>
      <div className="checks">
        {CHANGES.map((item) => (
          <label key={item}>
            <input type="checkbox" checked={picked.includes(item)} onChange={() => toggle(item)} /> {item}
          </label>
        ))}
      </div>
      <div className={picked.length ? "advice on" : "advice"} role="status">
        {picked.length ? (
          <>
            <Stethoscope />
            <p>
              <b>Book a doctor's appointment in the next few days.</b> Most breast changes aren't cancer, but any new
              one should be examined. Finding a problem early makes it much easier to treat.
            </p>
          </>
        ) : (
          <p>Tick anything that is new for you. Nothing here is saved or sent.</p>
        )}
      </div>
    </section>
  );
}

export default function BreastHealth() {
  return (
    <Page title="Breast health" intro="Five minutes once a month helps you learn what's normal for you.">
      <div className="columns">
        <Guide />
        <Checklist />
      </div>
      <p className="note">
        Self-checks don't replace screening. Ask your doctor when to have a clinical exam or mammogram,
        especially if you are over 40 or someone in your family has had breast or ovarian cancer.
      </p>
      <UltrasoundDemo />
    </Page>
  );
}
