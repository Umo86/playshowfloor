import { limitLevels } from "./personality.ts";
import {
  calendarWeeks,
  following,
  seasonName,
  type SeasonRecord,
} from "./calendar.ts";
import { arrange, width } from "./plan.ts";
import { clamp } from "./formulas.ts";
import { type Game, report, initial, mood, sign, log } from "./game.ts";
import { starterVenues } from "../data/entitlements.ts";
import { venues } from "../data/venues.ts";
import { types } from "../data/config.ts";
export function achievements(g: Game) {
  const r = report(g);
  if (g.phase !== "results") return [...g.awards];
  const list: Record<string, boolean> = {
    "Doors open": g.phase === "results",
    "In the black": r.profit > 0,
    "Six figures": r.profit >= 100000,
    "A full house": r.sqm >= g.gross * 0.47,
    "First thousand": r.sqm >= 1000,
    "Room to grow": g.gross > 5000,
    "On the map": r.rep >= 48,
    "Queues round the block": r.visitors > 10000,
    "City within a city": r.visitors >= 20000,
    "Trade favourite": r.score >= 90,
    "People’s choice": r.visitorScore >= 90,
    "See you next year": r.rebook >= 0.6,
    "The long game": g.edition >= 2,
    "Hat trick": g.edition >= 3,
    Comeback: g.mode === 1 && r.profit > 0,
    "House proud": g.office.length >= 3,
    "Dream team": g.team.length >= 7 && g.team.every((s) => mood(s) > 65),
    "Open to all": types[g.type].public,
    "Radio star": g.resolved >= 3,
    "Debt free": !g.loan,
    "Master planner": g.manual,
    "Partners in crime": g.team.some((s) =>
      Object.values(s.bonds).some((x) => x > 25),
    ),
    "No small talk": g.stands.length > 100,
    "Double act": g.season === "Autumn" && g.career.at(-1)?.finished === true,
    "Season sponsor": g.seasonBonus > 0,
    "Perfect pair":
      g.season === "Autumn" && g.seasonBonus > 0 && !!g.career.at(-1)?.bonus,
    "A decade on the floor": g.career.filter((s) => s.finished).length >= 19,
  };
  return [
    ...new Set([...g.awards, ...Object.keys(list).filter((k) => list[k])]),
  ];
}
export function record(g: Game): SeasonRecord {
  const r = report(g),
    finished = g.phase === "results";
  return {
    year: g.year,
    season: g.season,
    edition: g.edition,
    date: g.date,
    finished,
    net: g.received - g.cost,
    cash: g.cash,
    visitors: finished ? r.visitors : 0,
    stands: finished ? g.stands.length : 0,
    sqm: finished ? r.sqm : 0,
    rep: finished ? r.rep : clamp(g.rep - 10),
    score: finished ? r.score : 0,
    bonus: g.seasonBonus,
    investment: g.investment,
  };
}
export function renewals(g: Game) {
  return g.phase === "results"
    ? Math.round(g.stands.length * report(g).rebook)
    : 0;
}
// Build a separate, unsigned edition. Opening the review never mutates the close.
export function nextEdition(g: Game, release = false): Game {
  if (g.phase !== "results" && g.phase !== "lost")
    throw Error("Finish the edition first.");
  const last = record(g);
  const retained = g.stands
    .slice(0, release ? 0 : renewals(g))
    .map(({ earlyDiscount = 0, ...s }) => ({
      ...s,
      value: s.value + earlyDiscount,
      paid: false,
    }));
  const booked = new Set(retained.map((s) => s.id));
  const floor = [...arrange(g), ...g.reservePlots];
  const items = floor
    .filter((a) => a.id < 0 || booked.has(a.id) || a.plot)
    .map((a) =>
      a.plot && !booked.has(a.id)
        ? { ...a, id: -1000 - a.plot.number, k: 0 }
        : a,
    );
  const level = (k: number) =>
    items.find((a) => a.k === k && a.level)?.level ?? 0;
  const next: Game = {
    ...initial((g.seed + 971) >>> 0, g.simple),
    ...following(g),
    edition: g.edition + 1,
    planningWeeks: 26,
    week: 26,
    player: g.player,
    director: g.director,
    bio: g.bio,
    pronouns: g.pronouns,
    avatar: g.avatar,
    face: g.face,
    name: g.name,
    strap: g.strap,
    logo: g.logo,
    brand: g.brand,
    venue: g.venue,
    gross: g.gross,
    days: g.days,
    type: g.type,
    price: g.price,
    ticket: g.ticket,
    cash: g.cash,
    opening: g.cash,
    rep: last.rep,
    mode: g.mode === 2 ? 2 : 0,
    team: g.team.map((s) => ({
      ...s,
      off: s.weeksAway > 0,
      lastCare: "",
      away: s.weeksAway ? s.away : "",
      busy: 0,
      over: 0,
      energy: s.weeksAway
        ? s.energy
        : clamp(s.energy + 14, 0, Math.max(84, s.energy)),
      morale: s.weeksAway
        ? s.morale
        : clamp(s.morale + 4, 0, Math.max(86, s.morale)),
      note: s.weeksAway
        ? s.away
        : "Back from the break and ready for the next show.",
    })),
    office: g.office,
    budgets: g.budgets,
    weights: g.weights,
    growth: g.growth,
    items,
    manual: g.manual,
    customPlan: g.customPlan,
    nextPlot: g.nextPlot,
    wing: Math.max(g.wing, width(g)),
    reach: 3 * level(2),
    bonus: 2 * level(6),
    stands: retained,
    returning: retained.length,
    offset: g.offset,
    career: [...g.career, last],
    awards: achievements(g),
    archives: g.archives,
    low: g.low,
    feet: g.feet,
    sound: g.sound,
    tutorial: false,
  };
  next.team.forEach(limitLevels);
  return structuredClone(next);
}
export function startNext(
  g: Game,
  release = false,
  date = following(g).date,
  venue = g.venue,
): Game {
  const n = nextEdition(g, release);
  if (!calendarWeeks(n.season).includes(date))
    throw Error("Choose a week in " + n.season);
  if (
    venue !== g.venue &&
    (!starterVenues.includes(venue) || venues[venue].size < g.gross)
  )
    throw Error("Choose a venue that fits the floor.");
  n.venue = venue;
  n.date = date;
  sign(n);
  // A recovery partner provides capital, which is excluded from edition profit.
  if (n.cash < 80000 && n.mode !== 2) {
    n.investment = Math.ceil(300000 - n.cash);
    n.cash += n.investment;
    n.opening += n.investment;
    n.history = [n.cash];
    n.rep = clamp(n.rep - 8);
    log(
      n,
      "Recovery partner · £" +
        n.investment.toLocaleString("en-GB") +
        " in capital. Reputation reduced by 8.",
    );
  }
  log(
    n,
    seasonName(n) +
      " · " +
      n.returning +
      " exhibitors renewed. " +
      n.planningWeeks +
      " weeks to go.",
  );
  return n;
}
