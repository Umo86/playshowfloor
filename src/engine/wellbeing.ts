import { costs, furniture, needs } from "../data/config.ts";
import { type Game, type Staff, log, money, staffName } from "./game.ts";
import { clamp, random } from "./formulas.ts";
import { energyEffect, moraleEffect, limitLevels } from "./personality.ts";
import { isLifeKind } from "./life.ts";

export const actions = [
  {
    key: "coffee",
    label: "Tea and a breather",
    price: 35,
    detail: "Next hour · +1 energy and +1 food.",
  },
  {
    key: "praise",
    label: "Recognise good work",
    price: 50,
    detail: "Voucher · Next hour · +1 morale and +1 recognition.",
  },
  {
    key: "checkin",
    label: "Have a proper chat",
    price: 0,
    detail: "Next hour · −1 pressure, −1 focus and +1 social.",
  },
  {
    key: "coach",
    label: "Coach & give feedback",
    price: 0,
    detail: "Sharpen focus with a little effort.",
  },
  {
    key: "focus",
    label: "Book a quiet workspace",
    price: 180,
    detail: "Recover focus away from interruptions.",
  },
  {
    key: "leave",
    label: "Send on holiday",
    price: 0,
    detail: "One week off on full pay. Energy and focus recover on return.",
  },
  {
    key: "overtime",
    label: "Ask for overtime",
    price: 0,
    detail: "Three weeks of extra output. Energy and morale fall faster.",
  },
  {
    key: "train",
    label: "Train",
    price: 2800,
    detail: "Gain up to 3 skill points. Training uses energy.",
  },
  {
    key: "raise",
    label: "Raise salary",
    price: 0,
    detail: "Add £2,000 a year to pay and boost morale.",
  },
] as const;

export type ActionKey = (typeof actions)[number]["key"];

export const hourly = (key: string) =>
  key === "coffee" || key === "checkin" || key === "praise";

// The 40 ticks in a planning week represent working hours. Consume a queued
// gesture exactly once, including when several hours are simulated at once.
export function finishGesture(s: Staff) {
  if (!hourly(s.lastCare)) return false;
  const key = s.lastCare;
  s.lastCare = "";
  if (s.off || s.wait) return false;
  if (key === "coffee") {
    s.energy = clamp(s.energy + 1);
    s.needs[1] = clamp(s.needs[1] + 1);
  } else if (key === "checkin") {
    s.pressure = clamp(s.pressure - 1);
    s.needs[3] = clamp(s.needs[3] - 1);
    s.needs[2] = clamp(s.needs[2] + 1);
  } else {
    s.morale = clamp(s.morale + 1);
    s.needs[4] = clamp(s.needs[4] + 1);
  }
  limitLevels(s);
  s.note = actions.find((a) => a.key === key)!.label + " completed.";
  return true;
}

export function actionBlock(g: Game, s: Staff, key: ActionKey): string {
  if (g.phase !== "plan") return "Available during planning.";
  if (s.wait) return "Hasn’t started yet.";
  if (s.off) return s.away || "Away this week.";
  if (s.lastCare)
    return hourly(s.lastCare)
      ? "An action is already queued for this hour."
      : "Already helped this week.";
  const { call, target } = g.business;
  if (
    target === s.id &&
    (isLifeKind(call) || call === "retention" || call === "dismissal")
  )
    return "Resolve their pending decision first.";
  if (key === "train" && s.skill >= 95) return "Skill is at its limit.";
  if (key === "overtime") {
    if (s.over) return "Already working overtime.";
    if (s.energy < 40) return "Too tired for overtime.";
  }
  const action = actions.find((a) => a.key === key);
  if (!action) return "Unknown action.";
  if (action.price && g.mode !== 2 && g.cash < action.price)
    return "Not enough cash.";
  return "";
}

export function doAction(g: Game, id: number, key: ActionKey): boolean {
  const s = g.team.find((member) => member.id === id);
  const action = actions.find((a) => a.key === key);
  if (!s || !action || actionBlock(g, s, key)) return false;
  if (action.price) money(g, -action.price);
  s.lastCare = key;
  if (hourly(key)) {
    s.note = action.detail;
    log(g, staffName(s) + " · " + action.label + " queued for the next hour");
    return true;
  }
  const levels = () =>
    [s.energy, s.morale, ...s.needs, s.skill].map(Math.round);
  const before = levels();
  // Staff respond differently. Reloading the same week preserves the outcome.
  const roll = random(g.seed + g.week * 1381 + id * 67);
  const lift = (level: number, points: number) =>
    clamp(
      level +
        (points + Math.floor(roll() * 3) - 1) * clamp((100 - level) / 20, 0, 1),
    );
  switch (key) {
    case "coach":
      s.needs[3] = lift(s.needs[3], 6);
      s.needs[4] = lift(s.needs[4], 2);
      s.energy = clamp(s.energy - 1);
      break;
    case "focus":
      s.needs[3] = lift(s.needs[3], 13);
      s.needs[0] = lift(s.needs[0], 3);
      break;
    case "leave":
      s.off = true;
      s.away = "On holiday";
      s.weeksAway = 1;
      s.over = 0;
      break;
    case "overtime":
      s.over = 3;
      s.energy = clamp(s.energy - 5);
      s.morale = clamp(s.morale - 2);
      break;
    case "train":
      s.skill = Math.min(95, s.skill + 3);
      s.energy = clamp(s.energy - 4);
      break;
    case "raise":
      s.pay += 2000;
      s.morale = lift(s.morale, 6);
      s.needs[4] = lift(s.needs[4], 5);
      break;
  }
  limitLevels(s);
  const labels = ["Energy", "Morale", ...needs, "Skill"];
  const changes = levels().flatMap((v, i) => {
    const delta = v - before[i];
    return delta
      ? [labels[i] + (delta > 0 ? " +" : " −") + Math.abs(delta)]
      : [];
  });
  if (key === "leave")
    changes.push("On holiday this week. Energy and focus recover on return.");
  if (key === "raise") changes.unshift("Salary +£2,000/year");
  if (key === "overtime") changes.unshift("Three weeks of overtime");
  s.note = changes.join(" · ") || "No change this week.";
  log(g, staffName(s) + " · " + action.label);
  return true;
}

const needKeys = ["comfort", "food", "social", "focus", "recognition"] as const;
type OfficeBoost = { morale: number; energy?: number } & Partial<
  Record<(typeof needKeys)[number], number>
>;

// Furniture IDs are part of saved games. The shop and the simulation both use
// the same figures, including the smaller benefits in subsequent editions.
const benefits: { now: OfficeBoost; weekly: OfficeBoost }[] = [
  {
    // Extra desks
    now: { morale: 2, focus: 3 },
    weekly: { morale: 0.1, focus: 0.4 },
  },
  {
    // Coffee machine
    now: { morale: 3, energy: 3, food: 7 },
    weekly: { morale: 0.2, energy: 0.2, food: 1.5 },
  },
  {
    // Meeting room
    now: { morale: 3, social: 6 },
    weekly: { morale: 0.2, social: 1.5 },
  },
  {
    // Plants
    now: { morale: 2, comfort: 4 },
    weekly: { morale: 0.1, comfort: 0.5 },
  },
  {
    // Sofa
    now: { morale: 2, energy: 3, comfort: 5 },
    weekly: { morale: 0.2, energy: 0.3, comfort: 1 },
  },
  {
    // Planning wall
    now: { morale: 2, focus: 5, recognition: 3 },
    weekly: { morale: 0.2, focus: 0.8, recognition: 1 },
  },
  {
    // Larger studio
    now: { morale: 4, comfort: 5, focus: 4 },
    weekly: { morale: 0.3, comfort: 0.5, focus: 0.4 },
  },
];

function describeBoost(boost: OfficeBoost, count = 1) {
  const keys = ["morale", "energy", ...needKeys] as const;
  return keys
    .flatMap((key, i) => {
      const value = boost[key];
      if (!value) return [];
      const amount = Math.round((value / count) * 10) / 10;
      const label = i < 2 ? key : needs[i - 2].toLowerCase();
      return [`+${amount || "<0.1"} ${label}`];
    })
    .join(", ");
}

function applyBoost(s: Staff, boost: OfficeBoost, gains?: OfficeBoost) {
  // Leave headroom for individual care, without cutting already high levels.
  const add = (value: number, key: keyof OfficeBoost) => {
    const amount = Math.max(0, Math.min(95 - value, boost[key] ?? 0));
    if (gains) gains[key] = (gains[key] ?? 0) + amount;
    return value + amount;
  };
  s.morale = add(s.morale, "morale");
  if (boost.energy) s.energy = add(s.energy, "energy");
  needKeys.forEach((key, i) => {
    if (boost[key]) s.needs[i] = add(s.needs[i], key);
  });
}

export function officeBenefit(g: Game, index: number) {
  const item = benefits[index];
  if (!item) return { now: "", weekly: "", blocked: "Unknown item." };
  const blocked = g.office.includes(index)
    ? "Already installed."
    : g.phase !== "plan"
      ? "Available during planning."
      : g.mode !== 2 && g.cash < costs[index]
        ? "Not enough cash."
        : "";
  return {
    now: "Up to " + describeBoost(item.now),
    weekly: describeBoost(item.weekly) + " each week",
    blocked,
  };
}

export function buyFurniture(g: Game, index: number): string {
  if (officeBenefit(g, index).blocked) return "";
  money(g, -costs[index]);
  g.office.push(index);
  let count = 0;
  const gains: OfficeBoost = { morale: 0 };
  for (const s of g.team) {
    if (s.wait || s.off) continue;
    applyBoost(s, benefits[index].now, gains);
    limitLevels(s);
    count++;
  }
  const average = describeBoost(gains, count);
  const feedback =
    furniture[index] +
    " installed · " +
    (average
      ? `${average} on average for ${count} staff`
      : "Weekly benefits active");
  log(g, feedback);
  return feedback;
}

// Office ticks account for the workday. At the week boundary, apply weekend
// recovery and workload once, regardless of the animation or planning speed.
export function weeklyWellbeing(s: Staff, g: Game, rng: () => number) {
  s.lastCare = "";
  const variation = s.needs.map(() => 2 * rng() - 1);
  if (s.off) {
    const holiday = s.away === "On holiday" || s.away === "Recovery leave";
    const recover = (value: number, gain: number, ceiling: number) =>
      Math.max(value, Math.min(ceiling, value + gain));
    // Absence is paid by the ordinary payroll. Extended medical or parental
    // leave should not turn into a string of full holiday bonuses.
    s.energy = recover(
      s.energy,
      (holiday ? 37 : 26) + 3 * variation[0],
      holiday ? 92 : 75,
    );
    s.morale = recover(
      s.morale,
      (holiday ? 10 : 4) + variation[4],
      holiday ? 88 : 76,
    );
    const gains = holiday ? [15, 12, 6, 31, 3] : [6, 5, 3, 13, 2];
    s.needs = s.needs.map((v, i) =>
      recover(v, gains[i] + 2 * variation[i], holiday ? 90 : 77),
    );
    s.over = 0;
    limitLevels(s);
    return;
  }

  const overtime = s.over > 0;
  const rush = (g.week <= 6 ? 0.4 : 0) + s.pressure / 250;
  const earlyBird = s.traits.includes(5) || g.avatar.slice(9, 11).includes(5);
  const stamina = energyEffect(s.profile) + energyEffect(g.director.profile);
  const recovery = Math.max(0, 48 - s.energy) * 0.17;
  s.energy = clamp(
    s.energy +
      recovery -
      2.15 -
      rush +
      variation[0] +
      (overtime ? -10 : earlyBird ? 0.35 : 0) +
      0.35 * stamina,
  );
  const tired = Math.max(0, 45 - s.energy) / 20;
  s.needs = s.needs.map((level, i) => {
    if (i === 3) {
      const organisation = (s.profile[1] - 20) / 36;
      return clamp(
        level +
          Math.max(0, 56 - level) * 0.16 -
          0.55 -
          rush -
          tired +
          1.4 * variation[i] +
          organisation -
          (overtime ? 2 : 0),
      );
    }
    return clamp(
      level + (66 - level) * 0.15 + 2 * variation[i] + (overtime ? -1 : 2),
    );
  });
  const support = moraleEffect(s.profile) + moraleEffect(g.director.profile);
  const teamPlayer = s.traits.includes(7) || g.avatar.slice(9, 11).includes(7);
  const connection = (s.needs[2] + s.needs[4] - 120) / 45;
  s.morale = clamp(
    s.morale +
      (63 - s.morale) * 0.09 +
      variation[4] * 1.65 +
      connection +
      support +
      (teamPlayer ? 0.4 : 0) -
      tired -
      rush -
      (overtime ? 7 : 0),
  );
  benefits.forEach((bonus, index) => {
    if (g.office.includes(index)) applyBoost(s, bonus.weekly);
  });
  limitLevels(s);
}
