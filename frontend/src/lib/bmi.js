// Each band starts at `from` and runs up to the next one.
export const STANDARDS = {
  asian: {
    label: "Asian cut-offs",
    note: "The World Health Organization suggests lower action points for many Asian populations, because health risks can start at a lower BMI.",
    bands: [
      { name: "Underweight", from: 0 },
      { name: "Healthy range", from: 18.5 },
      { name: "Increased risk", from: 23 },
      { name: "High risk", from: 27.5 },
    ],
  },
  who: {
    label: "International",
    note: "These are the World Health Organization's general categories for adults.",
    bands: [
      { name: "Underweight", from: 0 },
      { name: "Healthy range", from: 18.5 },
      { name: "Overweight", from: 25 },
      { name: "Obesity", from: 30 },
    ],
  },
};

export const CM_PER_INCH = 2.54;
export const LB_PER_KG = 2.2046226;

const round1 = (n) => Math.round(n * 10) / 10;

export const bmiOf = (cm, kg) => round1(kg / (cm / 100) ** 2);

export const bandIndex = (bmi, bands) => bands.findLastIndex((band) => bmi >= band.from);

/** Weights in kg that fall in the healthy band for this height. */
export function healthyWeights(cm, bands) {
  const m2 = (cm / 100) ** 2;
  return [bands[1].from * m2, (bands[2].from - 0.1) * m2];
}

export function toFeet(cm) {
  const total = Math.round(cm / CM_PER_INCH);
  return { ft: Math.floor(total / 12), in: total % 12 };
}

export const fromFeet = (ft, inches) => (ft * 12 + inches) * CM_PER_INCH;
