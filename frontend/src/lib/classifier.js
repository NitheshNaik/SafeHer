// Runs the CNN trained in ml/train.py. Plain JavaScript, so images never leave the device
// and there is no machine-learning server to host.

export function readModel(manifest, buffer) {
  const weights = new Float32Array(buffer);
  let at = 0;
  const take = (n) => weights.subarray(at, (at += n));
  const nets = Array.from({ length: manifest.models }, () => {
    let input = 1;
    const convs = manifest.channels.map((output) => {
      const conv = { input, output, kernel: take(input * output * 9), bias: take(output) };
      input = output;
      return conv;
    });
    return { convs, weight: take(input), bias: take(1)[0] };
  });
  if (at !== weights.length) throw new Error("Model file doesn't match its manifest");
  return { ...manifest, nets };
}

/** 3x3 convolution with zero padding, ReLU, then 2x2 max-pooling. */
function convolve(x, size, { input, output, kernel, bias }) {
  const half = size / 2;
  const out = new Float32Array(output * half * half);
  const map = new Float32Array(size * size);
  for (let o = 0; o < output; o++) {
    map.fill(bias[o]);
    for (let i = 0; i < input; i++) {
      const from = i * size * size;
      const k = (o * input + i) * 9;
      for (let ky = 0; ky < 3; ky++) {
        for (let kx = 0; kx < 3; kx++) {
          const w = kernel[k + ky * 3 + kx];
          const dy = ky - 1;
          const dx = kx - 1;
          const y1 = Math.min(size, size - dy);
          const x1 = Math.min(size, size - dx);
          for (let y = Math.max(0, -dy); y < y1; y++) {
            const row = y * size;
            const source = from + (y + dy) * size + dx;
            for (let c = Math.max(0, -dx); c < x1; c++) map[row + c] += w * x[source + c];
          }
        }
      }
    }
    for (let y = 0; y < half; y++) {
      for (let c = 0; c < half; c++) {
        const p = 2 * y * size + 2 * c;
        out[(o * half + y) * half + c] = Math.max(0, map[p], map[p + 1], map[p + size], map[p + size + 1]);
      }
    }
  }
  return out;
}

const average = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;
const deviation = (values) => {
  const mean = average(values);
  return Math.sqrt(average(values.map((v) => (v - mean) ** 2)));
};

/** Brightness layout, symmetry and texture of a 64x64 image. Mirrors layout_stats in ml/train.py. */
function layoutStats(pixels) {
  const g = Array.from(pixels, (p) => p / 255);
  const blocks = Array.from({ length: 64 }, (_, b) =>
    Array.from({ length: 64 }, (_, i) => g[((b >> 3) * 8 + (i >> 3)) * 64 + (b % 8) * 8 + (i % 8)]),
  );
  const means = blocks.map(average);
  const eight = [0, 1, 2, 3, 4, 5, 6, 7];
  const rows = eight.map((r) => average(eight.map((c) => means[r * 8 + c])));
  const cols = eight.map((c) => average(eight.map((r) => means[r * 8 + c])));
  const pairs = [0, 1, 2, 3].map((c) => [cols[c], cols[7 - c]]);
  const local = blocks.map(deviation);
  const across = [];
  const down = [];
  g.forEach((v, i) => {
    if (i % 64 < 63) across.push(Math.abs(g[i + 1] - v));
    if (i < 63 * 64) down.push(Math.abs(g[i + 64] - v));
  });
  return [
    ...rows,
    ...pairs.map(([a, b]) => a + b),
    ...pairs.map(([a, b]) => Math.abs(a - b)),
    deviation(g),
    average(across),
    average(down),
    average(local),
    deviation(local),
    g.filter((v) => v < 0.04).length / g.length,
    g.filter((v) => v > 0.96).length / g.length,
  ];
}

/** How far an image is from the training ultrasounds (Mahalanobis distance). */
function distanceFrom({ mean, inverse }, stats) {
  const n = stats.length;
  const d = stats.map((v, i) => v - mean[i]);
  let sum = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) sum += d[i] * inverse[i * n + j] * d[j];
  return Math.sqrt(sum / n);
}

/**
 * Takes size*size greyscale pixels from 0 to 255. Returns the malignant score, and whether
 * the image resembles the training ultrasounds enough for that score to mean anything.
 */
export function classify(model, pixels) {
  let total = 0;
  for (const net of model.nets) {
    let size = model.size;
    let x = Float32Array.from(pixels, (p) => p / 255);
    for (const conv of net.convs) {
      x = convolve(x, size, conv);
      size /= 2;
    }
    let logit = net.bias;
    const area = size * size;
    for (let c = 0; c < net.weight.length; c++) {
      let sum = 0;
      for (let p = 0; p < area; p++) sum += x[c * area + p];
      logit += (sum / area) * net.weight[c];
    }
    total += 1 / (1 + Math.exp(-logit));
  }
  const distance = distanceFrom(model.familiarity, layoutStats(pixels));
  return { probability: total / model.nets.length, distance, familiar: distance <= model.familiarity.limit };
}

/** RGBA pixels to greyscale, plus how colourful the image is. Ultrasounds are nearly grey. */
export function toGrey(rgba) {
  const grey = new Uint8ClampedArray(rgba.length / 4);
  let colour = 0;
  for (let i = 0; i < grey.length; i++) {
    const [r, g, b] = [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]];
    grey[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    colour += Math.max(r, g, b) - Math.min(r, g, b);
  }
  return { grey, colour: colour / grey.length };
}
