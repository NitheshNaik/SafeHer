import { ImageUp, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { classify, readModel, toGrey } from "../lib/classifier.js";
import { Problem } from "./ui.jsx";

const SAMPLES = [1, 2, 3].map((n) => `/model/sample-${n}.png`);
const MAX_COLOUR = 12; // Average spread between colour channels. Scans are close to 0.

let loading;
function loadModel() {
  loading ??= Promise.all([
    fetch("/model/ultrasound.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("manifest")))),
    fetch("/model/ultrasound.bin").then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("weights")))),
  ])
    .then(([manifest, buffer]) => readModel(manifest, buffer))
    .catch((error) => {
      loading = undefined; // Allow another try.
      throw error;
    });
  return loading;
}

/** Centre-crops to a square and shrinks in halves, which avoids jagged artefacts. */
function squarePixels(bitmap, size) {
  const side = Math.min(bitmap.width, bitmap.height);
  let source = bitmap;
  let crop = [(bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side];
  let target = side;
  for (;;) {
    target = Math.max(size, Math.ceil(target / 2));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = target;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingQuality = "high";
    context.drawImage(source, ...crop, 0, 0, target, target);
    if (target === size) return context.getImageData(0, 0, size, size).data;
    source = canvas;
    crop = [0, 0, target, target];
  }
}

const percent = (n) => `${Math.round(n * 100)}%`;

function Result({ result, threshold }) {
  if (!result.familiar) {
    return (
      <>
        <h3>No score for this image</h3>
        <p>
          It doesn't look like the breast ultrasounds this model learned from, so any score would be meaningless.
          Mammograms and ordinary photos won't work here.
        </p>
      </>
    );
  }
  const malignant = result.probability >= threshold;
  return (
    <>
      <h3>Looks more like the {malignant ? "malignant" : "benign"} examples</h3>
      <div
        className="meter"
        role="meter"
        aria-label="Model score"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(result.probability * 100)}
      >
        <div style={{ width: percent(result.probability) }} />
        <i style={{ left: percent(threshold) }} />
      </div>
      <p className="meter-labels"><span>Benign</span><span>Malignant</span></p>
      <p>
        Model score {percent(result.probability)}. It calls anything from {percent(threshold)} up malignant. This is
        not the chance that someone has cancer.
      </p>
    </>
  );
}

export default function UltrasoundDemo() {
  const [preview, setPreview] = useState(null);
  const [state, setState] = useState({ status: "idle" });
  const [metrics, setMetrics] = useState(null);
  const [dragging, setDragging] = useState(false);
  const latest = useRef(0);

  useEffect(() => {
    loadModel().then((model) => setMetrics(model.metrics)).catch(() => {});
  }, []);
  useEffect(() => () => void (preview?.startsWith("blob:") && URL.revokeObjectURL(preview)), [preview]);

  const run = async (blob, url) => {
    const turn = ++latest.current;
    const finish = (next) => turn === latest.current && setState(next);
    setPreview(url);
    setState({ status: "busy" });
    let bitmap;
    try {
      bitmap = await createImageBitmap(blob);
    } catch {
      if (turn === latest.current) setPreview(null);
      return finish({ status: "error", text: "That file isn't an image we can open. Try a PNG or JPEG." });
    }
    try {
      const model = await loadModel();
      const { grey, colour } = toGrey(squarePixels(bitmap, model.size));
      const result = colour > MAX_COLOUR ? { familiar: false } : classify(model, grey);
      setMetrics(model.metrics);
      finish({ status: "done", result, threshold: model.threshold });
    } catch {
      finish({ status: "error", text: "The model couldn't load. Check your connection and try again." });
    } finally {
      bitmap.close();
    }
  };

  const pickFile = (file) => file && run(file, URL.createObjectURL(file));
  const pickSample = async (url) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("sample");
      await run(await response.blob(), url);
    } catch {
      setState({ status: "error", text: "That sample couldn't load. Check your connection and try again." });
    }
  };

  return (
    <section className="demo">
      <div className="demo-text">
        <h2>How does AI read an ultrasound?</h2>
        <p>
          This small neural network was trained for SafeHer on a public set of breast ultrasounds. It runs inside your
          browser, so images never leave your device.
        </p>
        {metrics && (
          <p>
            On {metrics.testImages} images it had never seen, it caught {percent(metrics.sensitivity)} of the cancers
            and was right about {percent(metrics.specificity)} of the rest. It misses about one cancer in{" "}
            {Math.round(1 / (1 - metrics.sensitivity))}, which is why it can't be used for diagnosis.
          </p>
        )}
        <p><b>This is a learning demo, not a medical test.</b> Only a doctor can tell you what your scan means.</p>
        <p className="muted">
          Data: BreastMNIST, from{" "}
          <a href="https://medmnist.com/" target="_blank" rel="noreferrer">MedMNIST v2</a>, CC BY 4.0.
        </p>
      </div>

      <div className="demo-tool">
        <p className="demo-label">Try a sample</p>
        <div className="samples">
          {SAMPLES.map((url, i) => (
            <button key={url} onClick={() => pickSample(url)} aria-pressed={preview === url}>
              <img src={url} alt={`Sample ultrasound ${i + 1}`} width="64" height="64" />
            </button>
          ))}
        </div>
        <label
          className={dragging ? "drop over" : "drop"}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pickFile(e.dataTransfer.files[0]); }}
        >
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => { pickFile(e.target.files[0]); e.target.value = ""; }}
          />
          {preview ? <img src={preview} alt="Selected" /> : <ImageUp />}
          <span>{preview ? "Choose another image" : "Or choose an ultrasound image"}</span>
        </label>
        <div className="demo-result" role="status">
          {state.status === "busy" && <p><LoaderCircle className="spin" /> Reading the image</p>}
          {state.status === "done" && <Result result={state.result} threshold={state.threshold} />}
        </div>
        <Problem>{state.status === "error" && state.text}</Problem>
      </div>
    </section>
  );
}
