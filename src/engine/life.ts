import { limitLevels } from "./personality.ts";
import { roles } from "../data/config.ts";
import { option, type Briefing } from "../data/briefings.ts";
import { clamp, random } from "./formulas.ts";
import { type Game, type Staff, log, staffName } from "./game.ts";

const kinds = ["illness", "baby", "surgery", "pay"] as const;
export type LifeKind = (typeof kinds)[number];
export const isLifeKind = (kind: string): kind is LifeKind =>
  kinds.some((item) => item === kind);

// Draw without replacement so a launch always has at least one absence.
// Detailed planning reserves weeks 36/34 for holidays, 8 for the scheduled
// briefing and sometimes 7 for freight. A collision must not delay a show.
export function lifeKind(g: Game): LifeKind | "" {
  if (g.phase !== "plan") return "";
  const rng = random(g.seed + g.edition * 997);
  const early = g.simple ? [36, 35, 34, 33] : [35, 33];
  const late = g.simple ? [9, 8, 7] : g.seed % 2 ? [9, 7] : [9];
  const firstWeek = early[Math.floor(rng() * early.length)];
  const lastWeek = late[Math.floor(rng() * late.length)];
  const first = Math.floor(rng() * kinds.length);
  if (g.planningWeeks === 52 && g.week === firstWeek) return kinds[first];
  if (g.week !== lastWeek) return "";
  return kinds[
    (first + 1 + Math.floor(rng() * (kinds.length - 1))) % kinds.length
  ];
}

export function startLife(g: Game, kind: string): boolean {
  if (
    g.phase !== "plan" ||
    !isLifeKind(kind) ||
    g.business.call ||
    g.rulings.some((r) => r.week === g.week)
  )
    return false;
  const available = g.team.filter((s) => !s.wait && !s.off && !s.weeksAway);
  if (!available.length) return false;
  const draw = random(g.seed + g.edition * 379 + g.week * 1879);
  const colleague = available[Math.floor(draw() * available.length)];
  g.business.call = kind;
  g.business.target = colleague.id;
  log(g, "Team · " + lifeBrief(g)!.title);
  return true;
}

const leave = {
  illness: { away: "Off sick", min: 1, max: 3, title: " is off sick" },
  baby: {
    away: "Parental leave",
    min: 12,
    max: 24,
    title: " has welcomed a baby",
  },
  surgery: {
    away: "Recovering from surgery",
    min: 4,
    max: 10,
    title: " is recovering from surgery",
  },
};
const money = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");
const raise = (s: Staff) =>
  Math.max(1000, Math.round((s.pay * 0.06) / 500) * 500);
function absence(g: Game, s: Staff, kind: Exclude<LifeKind, "pay">) {
  const reason = leave[kind];
  const draw = random(g.seed + g.edition * 919 + g.week * 101 + s.id * 47);
  const weeks = reason.min + Math.floor(draw() * (1 + reason.max - reason.min));
  // The agency bills a premium over basic pay, rounded to the nearest £25.
  const rate = Math.round(((s.pay / 52) * 1.4) / 25) * 25;
  return { ...reason, weeks, rate };
}

export function lifeBrief(g: Game): Briefing | undefined {
  const { call, target } = g.business;
  if (g.phase !== "plan" || !isLifeKind(call)) return;
  const person = g.team.find((s) => s.id === target);
  if (!person) return;
  const name = staffName(person);
  const base = {
    source: "Team",
    department: person.dep,
    detail: person.communityTitle || roles[person.dep][person.role],
  };
  if (call === "pay") {
    const extra = raise(person);
    return {
      ...base,
      title: name + " wants a pay rise",
      text:
        "They’ve asked for " +
        money(extra) +
        " more a year. They currently earn " +
        money(person.pay) +
        ".",
      choices: [
        {
          ...option("Give the " + money(extra) + " annual raise", 0, 0, 0, 0),
          outcome:
            money(person.pay + extra) + " a year. Their morale improves.",
        },
        {
          ...option("Keep pay as it is", 0, 0, 0, 0),
          outcome: "No extra cost. Their morale drops.",
        },
      ],
    };
  }
  const { weeks, rate, title } = absence(g, person, call);
  return {
    ...base,
    title: name + title,
    text:
      "They’ll be away for " +
      weeks +
      (weeks === 1 ? " week" : " weeks") +
      " on full pay. Who will take their place?",
    choices: [
      {
        ...option("Hire cover at " + money(rate) + " a week", 0, 0, 0, 0),
        outcome:
          money(rate * weeks) +
          " total for a temp with 85% of their base skill.",
      },
      {
        ...option("Leave the role open", 0, 0, 0, 0),
        outcome: "No agency fees. The team works one person short.",
      },
    ],
  };
}

export function handleLife(g: Game, index: number): boolean {
  const { call, target } = g.business;
  if (g.phase !== "plan" || !isLifeKind(call) || (index !== 0 && index !== 1))
    return false;
  const person = g.team.find((s) => s.id === target);
  if (!person) return false;
  if (call === "pay") {
    if (index === 0) person.pay += raise(person);
    person.morale = clamp(person.morale + (index === 0 ? 8 : -7));
  } else {
    const { weeks, rate, away } = absence(g, person, call);
    person.off = true;
    person.away = away;
    person.weeksAway = weeks;
    person.covered = index === 0;
    person.coverRate = person.covered ? rate : 0;
    person.over = 0;
    person.note =
      away + (person.covered ? " · agency cover in place." : " · no cover.");
  }
  limitLevels(person);
  g.business.call = "";
  g.business.target = -1;
  return true;
}
