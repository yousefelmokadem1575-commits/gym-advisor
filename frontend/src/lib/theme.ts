import type { CSSProperties } from "react";

// Colour system: every section of the app owns one accent, so nothing looks the same.
export const ACCENT = {
  today: "#E8232A",
  week: "#FF7A1A",
  meals: "#FFB020",
  print: "#CBD5E1",
  profile: "#FF8F70",
  studio: "#E8232A",
  coach: "#F5F5F5",
} as const;

export type AccentKey = keyof typeof ACCENT;

// Split types get their own colour so the week reads at a glance.
export const DAY_ACCENT: Record<string, string> = {
  push: "#E8232A",
  pull: "#FF7A1A",
  legs: "#CBD5E1",
  upper: "#F5F5F5",
  lower: "#FF8F70",
  full_a: "#E8232A",
  full_b: "#FF7A1A",
  full_c: "#CBD5E1",
  chest_back: "#E8232A",
  shoulders_arms: "#FFB020",
  rest: "#64748B",
};

export const MEAL_ACCENT: Record<string, string> = {
  breakfast: "#FFD166",
  pre_workout: "#FF7A1A",
  post_workout: "#E8232A",
  lunch: "#FFB020",
  dinner: "#CBD5E1",
  snacks: "#F5F5F5",
};

// Real training photos (Pexels, free licence). Exercises without a matching photo fall back
// to the machine drawing + the 3D model and say so on screen.
export const EX_IMAGE: Record<string, string> = {
  "bench-press": "bench-press",
  "incline-smith-press": "incline-smith-press",
  "cable-fly": "cable-fly",
  "shoulder-press-machine": "shoulder-press-machine",
  "lateral-raise": "lateral-raise",
  "triceps-pushdown": "triceps-pushdown",
  "overhead-triceps-extension": "overhead-triceps-extension",
  "lat-pulldown": "lat-pulldown",
  "seated-cable-row": "seated-cable-row",
  "chest-supported-row": "chest-supported-row",
  "face-pull": "face-pull",
  "barbell-curl": "barbell-curl",
  "hammer-curl": "hammer-curl",
  "back-squat": "back-squat",
  "leg-press": "leg-press",
  "leg-extension": "leg-extension",
  "romanian-deadlift": "romanian-deadlift",
};

export const exPhoto = (slug?: string) => (slug && EX_IMAGE[slug] ? `/img/ex/${EX_IMAGE[slug]}.jpg` : null);

export const accentVars = (color: string) => ({ "--accent": color }) as CSSProperties;

/** Readable text colour (white or near-black) for a given background colour. */
export function inkOn(hex: string): string {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.3 ? "#060607" : "#FFFFFF";
}
