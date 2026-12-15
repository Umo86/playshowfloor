import type { Game } from "./game.ts";

// UK events base pay in role order (data/config). Commission lives in Sales.
const bands = [
  [
    [29000, 37000],
    [40000, 55000],
    [40000, 55000],
  ],
  [
    [30000, 38000],
    [40000, 50000],
    [35000, 50000],
  ],
  [
    [28000, 35000],
    [40000, 50000],
    [34000, 46000],
    [38000, 52000],
  ],
  [[60000, 75000]],
];
export function annualPay(dep: number, role: number, skill: number) {
  const [low, high] = bands[dep][role];
  const experience = Math.max(0, Math.min(1, (skill - 35) / 60));
  return Math.round((low + (high - low) * experience) / 500) * 500;
}
export const directorPay = annualPay(3, 0, 60);
export const costLabels = {
  staff: "Team salaries",
  cover: "Agency cover",
  directorSalary: "Your salary",
  ni: "Employer National Insurance",
  pension: "Employer pensions",
  rent: "Office rent & overflow desks",
  utilities: "Utilities & cleaning",
  tools: "Event software & communications",
  services: "Show insurance & administration",
};
export function emptyCosts() {
  return {
    staff: 0,
    cover: 0,
    directorSalary: 0,
    ni: 0,
    pension: 0,
    rent: 0,
    utilities: 0,
    tools: 0,
    services: 0,
  };
}
export type Costs = ReturnType<typeof emptyCosts>;
export const lines = Object.keys(costLabels) as (keyof Costs)[];
export const total = (costs: Costs) =>
  lines.reduce((v, key) => v + costs[key], 0);

export const deskCapacity = (g: Game) =>
  (g.office.includes(6) ? 14 : 8) + (g.office.includes(0) ? 2 : 0);
// The current week is offset zero. People on leave stay on payroll.
// These are fixed game assumptions, ignoring reliefs and personal tax.
export function runningCosts(g: Game, offset = 0): Costs {
  const c = emptyCosts();
  const team = g.team.filter((s) => s.wait <= offset);
  const people = team.length + 1;
  for (const pay of [directorPay, ...team.map((s) => s.pay)]) {
    c.ni += (0.15 * Math.max(0, pay - 5000)) / 52;
    c.pension += (0.03 * Math.max(0, Math.min(pay, 50270) - 6240)) / 52;
  }
  c.directorSalary = directorPay / 52;
  c.staff = team.reduce((v, s) => v + s.pay / 52, 0);
  c.cover = team.reduce(
    (v, s) => v + (s.covered && s.weeksAway > offset ? s.coverRate : 0),
    0,
  );
  const large = g.office.includes(6);
  const desks = deskCapacity(g);
  c.rent = (large ? 740 : 460) + Math.max(0, people - desks) * 95;
  c.utilities = (large ? 130 : 85) + people * 4;
  c.tools = people * 22;
  c.services = 115 + people * 5;
  return c;
}
export function accumulate(to: Costs, weekly: Costs, weeks = 1) {
  for (const key of lines) to[key] += weekly[key] * weeks;
}
export function remainingCosts(g: Game) {
  const c = emptyCosts();
  const starts = [
    ...new Set([
      0,
      ...g.team
        .flatMap((s) => [s.wait, s.weeksAway])
        .filter((w) => w > 0 && w < g.week),
      g.week,
    ]),
  ].sort((a, b) => a - b);
  for (let i = 1; i < starts.length; i++)
    accumulate(c, runningCosts(g, starts[i - 1]), starts[i] - starts[i - 1]);
  return c;
}
export function validCosts(c: Costs) {
  return !!c && lines.every((key) => Number.isFinite(c[key]) && c[key] >= 0);
}
