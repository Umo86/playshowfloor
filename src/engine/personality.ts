import type { Game, Staff } from "./game.ts";
import { clamp } from "./formulas.ts";

export type Profile = [number, number, number, number, number];
export const traits = [
  ["Drive", "Output and ambition"],
  ["Organisation", "Planning and delivery"],
  ["Sociability", "Sales and outreach"],
  ["Empathy", "Trust and morale"],
  ["Composure", "Energy under pressure"],
] as const;

export const styles: Record<string, Profile> = {
  Balanced: [20, 20, 20, 20, 20],
  Driven: [35, 17, 31, 7, 10],
  Planner: [19, 34, 10, 14, 23],
  Mentor: [13, 16, 16, 32, 23],
};
export const maxTrait = 40;

export function validProfile(p: unknown): p is Profile {
  return (
    Array.isArray(p) &&
    p.length === 5 &&
    p.every((v) => Number.isInteger(v) && v >= 0 && v <= maxTrait) &&
    p.reduce((a, b) => a + b, 0) === 100
  );
}
// Move whole points between the unlocked traits. Amounts never leave the budget.
export function allocate(
  profile: Profile,
  index: number,
  target: number,
  pinned: number[] = [],
): Profile {
  const next: Profile = [...profile];
  if (
    pinned.includes(index) ||
    !Number.isInteger(target) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= next.length
  )
    return next;
  const change = clamp(target, 0, maxTrait) - next[index];
  const step = Math.sign(change);
  for (let n = 0; n < Math.abs(change); n++) {
    let other = -1;
    for (let i = 0; i < next.length; i++) {
      if (i === index || pinned.includes(i)) continue;
      if (other === -1 || step * (next[i] - next[other]) > 0) other = i;
    }
    if (other < 0 || next[other] - step < 0 || next[other] - step > maxTrait)
      break;
    next[other] -= step;
    next[index] += step;
  }
  return next;
}

const starterStyles: Profile[] = [
  [25, 17, 24, 18, 16],
  [18, 23, 21, 21, 17],
  [21, 18, 22, 21, 18],
  [19, 24, 21, 19, 17],
  [17, 20, 25, 20, 18],
  [18, 25, 15, 18, 24],
  [20, 22, 14, 23, 21],
];
export function workStyle(id = -1) {
  const options = [
    ...starterStyles,
    styles.Driven,
    styles.Mentor,
    styles.Planner,
  ];
  const profile = id < 0 ? styles.Balanced : options[id % options.length];
  return { profile: [...profile] as Profile, pressure: 0, warned: false };
}
export type WorkStyle = ReturnType<typeof workStyle>;
export function validStyle(style: WorkStyle) {
  return (
    style &&
    validProfile(style.profile) &&
    Number.isInteger(style.pressure) &&
    style.pressure >= 0 &&
    style.pressure <= 100 &&
    typeof style.warned === "boolean"
  );
}
// Skill is role-specific. A change of department can change the fit, not the underlying training.
export function aptitude(p: Profile, department: number) {
  const [drive, org, social] = p;
  const weights = [
    [0.6, 0.1, 0.5],
    [0.4, 0.4, 0.4],
    [0.35, 0.8, 0.05],
    [0.45, 0.45, 0.3],
  ][department] ?? [0.45, 0.45, 0.3];
  return Math.round(
    (drive - 20) * weights[0] +
      (org - 20) * weights[1] +
      (social - 20) * weights[2],
  );
}
export const skillFor = (s: Staff) =>
  clamp(s.skill + aptitude(s.profile, s.dep), 1, s.pressure === 100 ? 99 : 100);

// An HR threshold must always remain visible. Role skill comes next, then
// the highest wellbeing reading. Reserve 100 even after rounding in the UI.
export function limitLevels(s: Staff) {
  const high = Math.max(s.energy, s.morale, ...s.needs);
  if (high < 99.5) return;
  const reserved =
    s.pressure === 100 || Math.round(skillFor(s)) === 100 || s.skill >= 99.5;
  let used = reserved;
  function reading(v: number) {
    if (!used && v === high) {
      used = true;
      return Math.min(100, v);
    }
    return Math.min(99, v);
  }
  s.energy = reading(s.energy);
  s.morale = reading(s.morale);
  s.needs = s.needs.map(reading);
}
export const leadership = (g: Game, d: number) =>
  1 + aptitude(g.director.profile, d) / 100;
export const moraleEffect = (p: Profile) => (p[3] - 20) / 20;
export const energyEffect = (p: Profile) => (p[4] - 20) / 16;

export function pressureRate([drive, , , empathy, calm]: Profile) {
  return Math.max(
    0,
    Math.round(
      (drive - 20) * 0.85 + (20 - empathy) * 0.65 + (20 - calm) * 0.55 - 8,
    ),
  );
}
export function riskLabel(p: Profile) {
  const n = pressureRate(p);
  return n >= 12 ? "High" : n > 0 ? "Raised" : "Low";
}
export function strain(w: WorkStyle, over = false, rest = false) {
  const rate = pressureRate(w.profile);
  const increase = rest ? -30 : (rate || -6) + (over ? 14 : 0);
  w.pressure = clamp(w.pressure + increase);
}
export function support(w: WorkStyle) {
  const p = w.profile;
  // Coaching trades a little output for stronger listening and composure.
  const next = [...p] as Profile;
  while (pressureRate(next) > 0) {
    const src = next[0] > 20 ? 0 : next[1] > next[2] ? 1 : 2;
    const dest = next[3] < next[4] ? 3 : 4;
    if (!next[src] || next[dest] >= maxTrait) break;
    next[src]--;
    next[dest]++;
  }
  w.profile = next;
  w.pressure = 0;
  w.warned = false;
}
