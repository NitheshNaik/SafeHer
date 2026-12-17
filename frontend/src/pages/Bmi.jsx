import { useState } from "react";
import { Page } from "../components/ui.jsx";
import { useApp } from "../lib/AppState.jsx";
import {
  bandIndex, bmiOf, CM_PER_INCH, fromFeet, healthyWeights, LB_PER_KG, STANDARDS, toFeet,
} from "../lib/bmi.js";
import { load, save } from "../lib/storage.js";

const SCALE = [14, 40]; // BMI values at each end of the bar
const HEIGHT = [120, 210]; // cm
const WEIGHT = [30, 160]; // kg

/** Keeps half-typed numbers local, and only reports values that are in range. */
function NumberInput({ label, unit, value, min, max, onChange }) {
  const [draft, setDraft] = useState(null); // What's being typed, or null when not editing.
  const text = draft ?? String(value);
  const valid = text.trim() !== "" && Number(text) >= min && Number(text) <= max;
  return (
    <label className="number">
      <input
        type="number"
        inputMode="decimal"
        aria-label={label}
        aria-invalid={!valid}
        title={`From ${min} to ${max}`}
        min={min}
        max={max}
        step="any"
        value={text}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          setDraft(e.target.value);
          const next = Number(e.target.value);
          if (e.target.value.trim() !== "" && next >= min && next <= max) onChange(next);
        }}
      />
      {unit}
    </label>
  );
}

function Slider({ label, value, min, max, onChange, text }) {
  const clamped = Math.min(max, Math.max(min, value));
  return (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={text}
      min={min}
      max={max}
      value={clamped}
      style={{ "--fill": `${((clamped - min) / (max - min)) * 100}%` }}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export default function Bmi() {
  const { notify } = useApp();
  const [cm, setCm] = useState(160);
  const [kg, setKg] = useState(56);
  const [metric, setMetric] = useState(true);
  const [standard, setStandard] = useState("asian");
  const [history, setHistory] = useState(() => load("bmi", []));

  const { bands, note } = STANDARDS[standard];
  const bmi = bmiOf(cm, kg);
  const active = bandIndex(bmi, bands);
  const feet = toFeet(cm);
  const weight = (value) => (metric ? `${value.toFixed(1)} kg` : `${Math.round(value * LB_PER_KG)} lb`);
  const [low, high] = healthyWeights(cm, bands);
  const position = (value) => Math.min(100, Math.max(0, ((value - SCALE[0]) / (SCALE[1] - SCALE[0])) * 100));

  const record = (next) => {
    setHistory(next);
    save("bmi", next.length ? next : undefined);
  };
  const saveResult = () => {
    const today = new Date().toLocaleDateString("en-CA");
    record([{ date: today, bmi, kg }, ...history.filter((entry) => entry.date !== today)].slice(0, 10));
    notify("Saved on this device.");
  };

  return (
    <Page title="BMI" intro="Move the sliders or type. Your result updates as you go.">
      <div className="columns">
        <section className="card">
          <div className="segmented" role="group" aria-label="Units">
            <button aria-pressed={metric} onClick={() => setMetric(true)}>cm, kg</button>
            <button aria-pressed={!metric} onClick={() => setMetric(false)}>ft, lb</button>
          </div>

          <div className="measure">
            <div className="measure-head">
              <h2>Height</h2>
              {metric ? (
                <NumberInput label="Height in centimetres" unit="cm" value={Math.round(cm)} min={100} max={230} onChange={setCm} />
              ) : (
                <div className="row">
                  <NumberInput label="Height, feet" unit="ft" value={feet.ft} min={4} max={7} onChange={(ft) => setCm(fromFeet(ft, feet.in))} />
                  <NumberInput label="Height, inches" unit="in" value={feet.in} min={0} max={11} onChange={(n) => setCm(fromFeet(feet.ft, n))} />
                </div>
              )}
            </div>
            {metric ? (
              <Slider label="Height" text={`${Math.round(cm)} centimetres`} value={Math.round(cm)} min={HEIGHT[0]} max={HEIGHT[1]} onChange={setCm} />
            ) : (
              <Slider
                label="Height"
                text={`${feet.ft} feet ${feet.in} inches`}
                value={Math.round(cm / CM_PER_INCH)}
                min={48}
                max={83}
                onChange={(inches) => setCm(inches * CM_PER_INCH)}
              />
            )}
          </div>

          <div className="measure">
            <div className="measure-head">
              <h2>Weight</h2>
              {metric ? (
                <NumberInput key="kg" label="Weight in kilograms" unit="kg" value={Math.round(kg * 10) / 10} min={20} max={250} onChange={setKg} />
              ) : (
                <NumberInput key="lb" label="Weight in pounds" unit="lb" value={Math.round(kg * LB_PER_KG)} min={44} max={551} onChange={(lb) => setKg(lb / LB_PER_KG)} />
              )}
            </div>
            {metric ? (
              <Slider label="Weight" text={`${Math.round(kg)} kilograms`} value={Math.round(kg)} min={WEIGHT[0]} max={WEIGHT[1]} onChange={setKg} />
            ) : (
              <Slider
                label="Weight"
                text={`${Math.round(kg * LB_PER_KG)} pounds`}
                value={Math.round(kg * LB_PER_KG)}
                min={66}
                max={352}
                onChange={(lb) => setKg(lb / LB_PER_KG)}
              />
            )}
          </div>
        </section>

        <section className="card result" aria-label="Result">
          <p className="bmi-value" aria-live="polite"><strong>{bmi.toFixed(1)}</strong> {bands[active].name}</p>
          <div className="scale" aria-hidden="true">
            <div className="scale-marker" style={{ left: `${position(bmi)}%` }} />
            <div className="scale-bar">
              {bands.map((band, i) => (
                <div
                  key={band.name}
                  className={i === active ? "active" : ""}
                  style={{ width: `${position(bands[i + 1]?.from ?? SCALE[1]) - position(band.from)}%` }}
                />
              ))}
            </div>
            {bands.slice(1).map((band) => (
              <span key={band.from} style={{ left: `${position(band.from)}%` }}>{band.from}</span>
            ))}
          </div>
          <p>
            For your height, the healthy range is about <b>{weight(low)}</b> to <b>{weight(high)}</b>.
          </p>
          <div className="segmented" role="group" aria-label="Cut-offs">
            {Object.entries(STANDARDS).map(([key, { label }]) => (
              <button key={key} aria-pressed={standard === key} onClick={() => setStandard(key)}>{label}</button>
            ))}
          </div>
          <p className="muted">{note}</p>
          <button className="btn" onClick={saveResult}>Save result</button>
        </section>
      </div>

      {history.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Saved results</h2>
            <button className="btn quiet small" onClick={() => record([])}>Clear</button>
          </div>
          <table>
            <thead><tr><th>Date</th><th>Weight</th><th>BMI</th></tr></thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.date}>
                  <td>
                    {new Date(`${entry.date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td>{weight(entry.kg)}</td>
                  <td>{entry.bmi.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <p className="note">
        BMI is a rough guide for adults. It can't tell muscle from fat, and it doesn't apply in pregnancy or to
        anyone under 18. Talk to a doctor before making changes because of it.
      </p>
    </Page>
  );
}
