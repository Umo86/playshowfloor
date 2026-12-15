import { rules } from "../data/config.ts";
export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (x: number, a = 0, b = 100) => Math.max(a, Math.min(b, x));
export const capacity = (gross: number) => gross * rules.saleable;
export const salary = (skill: number, ops: boolean) =>
  Math.round((ops ? 36000 : 32000) * (0.4 + skill / 100));
export function marketing(
  effective: number,
  spend: number,
  skill: number,
  budget: number,
  rep: number,
  audience: number,
) {
  effective +=
    spend *
    (0.7 + 0.3 * Math.min(1.3, skill / Math.max(1, budget / 1000))) *
    (0.8 + (0.4 * rep) / 100);
  const registrations = audience * (1 - Math.exp(-effective / 300000));
  return { effective, registrations, visitors: registrations * 0.45 };
}
export function chance(
  skill: number,
  reference: number,
  price: number,
  rep: number,
  registrations: number,
  cap: number,
  wanted: number,
  week: number,
  sold: number,
  pool: number,
) {
  return (
    ((0.048 * skill) / 60) *
    clamp((reference / price) ** 2, 0.3, 1.6) *
    (0.75 + (0.8 * rep) / 100) *
    (0.7 + 0.6 * Math.min(1, registrations / (cap * wanted))) *
    (week > 36 ? 0.8 : week > 12 ? 1 : 1.3) *
    (1 - sold / pool)
  );
}
export function operations(
  sold: number,
  budget: number,
  skill: number,
  income: number,
) {
  const need = 35000 + sold * 45,
    quality =
      Math.min(1.15, budget / need) * Math.min(1.1, skill / (sold * 0.06 + 20));
  return {
    need,
    quality,
    emergencyCost: Math.max(0, need - budget) * 1.5,
    refunds: income * 0.35 * Math.max(0, 0.75 - quality),
  };
}
export function results(
  income: number,
  visitors: number,
  cap: number,
  sold: number,
  wanted: number,
  quality: number,
  price: number,
  reference: number,
  rep: number,
) {
  const sponsorship = income * 0.12 * Math.min(1.2, visitors / (cap * 3)),
    exhibitorScore = clamp(
      55 * Math.min(1.1, visitors / Math.max(1, sold) / wanted) +
        45 * Math.min(1, quality) -
        60 * Math.max(0, price / reference - 1.1),
    );
  return {
    sponsorship,
    exhibitorScore,
    rebookRate: clamp((exhibitorScore - 40) / 70, 0, 0.75),
    newReputation: 0.5 * rep + 0.5 * exhibitorScore,
  };
}
