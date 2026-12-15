import { limitLevels } from "./personality.ts";
import { cards, type Card } from "../data/cards.ts";
import { arrange, width, issues } from "./plan.ts";
import { types } from "../data/config.ts";
import { clamp, random } from "./formulas.ts";
import {
  type Game,
  average,
  money,
  log,
  report,
  settle,
  share,
  weekly,
  sold,
} from "./game.ts";
export const periods = [
  "Before opening",
  "Morning",
  "Midday",
  "Afternoon",
  "Close",
];
export const calls = [
  "Badge printer jam",
  "Queue at the west doors",
  "Loose barrier",
  "Power cut on row C",
  "Directions missing",
  "Bins overflowing",
  "Delivery at the wrong gate",
  "Wi-Fi outage",
  "First aid cover needed",
  "Theatre running late",
];
export function eligible(g: Game, c: Card) {
  const d = g.phase === "plan" ? g.week : g.day;
  if (c.phase !== g.phase || d < c.min || d > c.max) return false;
  const w = c.when;
  if (w === undefined) return true;
  if (typeof w === "number") return risk(g, w) > 0.19;
  switch (w) {
    case "cheap":
      return g.budgets[1] < 135000 || g.price < types[g.type].reference;
    case "busy":
      return sold(g) > g.gross * 0.25;
    case "tired":
      return g.team.some((s) => s.energy < 48 || s.over > 0);
    case "premium":
      return g.price >= types[g.type].reference || g.budgets[2] > 20000;
    case "shell":
      return g.stands.some((s) => s.shell);
    case "weak":
      return (
        g.budgets[1] < 35000 + sold(g) * 45 ||
        g.team.filter((s) => s.dep === 2).length < 2
      );
    case "late":
      return g.week <= 10;
    case "public":
      return types[g.type].public;
  }
}
export function risk(g: Game, i: number) {
  return clamp(
    0.13 +
      0.68 *
        (1 -
          (g.budgets[1] * share(g, 1, i)) /
            Math.max(110000, 35000 + sold(g) * 45)),
    0.05,
    0.9,
  );
}
function draw(g: Game) {
  const rng = random(
    g.seed + g.week * 813 + g.day * 339 + g.period * 41 + g.seen.length,
  );
  const pool = cards
    .map((c, i) => (eligible(g, c) && !g.seen.includes(i) ? i : -1))
    .filter((i) => i >= 0);
  if (pool.length) {
    const id = pool[Math.floor(rng() * pool.length)];
    g.card = id;
    g.seen.push(id);
    log(g, cards[id].title);
  }
}
export function decide(g: Game, index: number) {
  const card = cards[g.card],
    c = card?.choices[index];
  if (!c) return;
  const calm =
    g.phase !== "plan" &&
    (g.avatar.slice(9, 11).includes(1) ||
      g.team.some((s) => s.traits.includes(1) && !s.busy && !s.wait && !s.off));
  const impact = (x: number) => (x < 0 && calm ? x / 2 : x);
  money(g, c.cash);
  g.reach += impact(c.visitors);
  g.bonus += impact(c.score);
  g.team.forEach((s) => {
    s.morale = clamp(s.morale + impact(c.mood));
    limitLevels(s);
  });
  g.card = -1;
  log(g, card.title + " · " + c.label);
}
export function dispatch(g: Game, id: number, incident: number) {
  const s = g.team.find((s) => s.id === id);
  if (!s || s.busy || s.wait || s.off || !g.incidents.includes(incident))
    return;
  s.busy = 2;
  s.energy = clamp(s.energy - (s.dep === 2 ? 6 : 11));
  g.incidents.splice(g.incidents.indexOf(incident), 1);
  g.resolved++;
  log(g, calls[incident] + " resolved.");
}
export function advanceGame(g: Game, run = false, events = true) {
  if (g.card >= 0) return;
  if (g.phase === "plan") {
    do {
      weekly(g);
      if ((g as Game).phase === "lost") return;
      if (
        events &&
        (!g.week || [49, 43, 36, 29, 23, 17, 11, 7, 3].includes(g.week))
      )
        draw(g);
    } while (
      run &&
      g.week &&
      g.card < 0 &&
      ![40, 26, 20, 12, 6, 1].includes(g.week) &&
      g.cash >= 0
    );
    return;
  }
  if (!["build", "open", "close"].includes(g.phase)) return;
  if (
    g.phase === "build" &&
    g.day === 3 &&
    g.period === 4 &&
    issues(arrange(g), width(g)).size
  ) {
    log(g, "Opening blocked. Repair the plan or use Auto-arrange.");
    return;
  }
  g.team.forEach((s) => {
    s.busy = Math.max(0, s.busy - 1);
    s.energy = clamp(s.energy + (g.period === 4 ? 13 : -2));
    limitLevels(s);
  });
  for (const i of g.incidents) {
    g.bonus -= 2;
    g.reach--;
    log(g, calls[i] + " went unresolved. Exhibitor score −2.");
  }
  g.incidents = [];
  if (++g.period === 5) {
    g.period = 0;
    g.day++;
    if (g.phase === "build" && g.day > 3) {
      g.phase = "open";
      g.day = 1;
      g.reach += Math.round(random(g.seed + 13)() * 14 - 7);
      log(g, "Weather forecast updated.");
    } else if (g.phase === "open" && g.day > g.days) {
      g.phase = "close";
      g.day = 1;
    } else if (g.phase === "close") {
      settle(g);
      return;
    }
  }
  if (!events) return;
  if (g.period === 1 || (g.phase === "open" && g.period === 3)) {
    draw(g);
  }
  if (g.phase === "open" && g.period > 0 && g.period < 4) {
    const rng = random(g.seed + g.day * 131 + g.period);
    g.incidents = calls
      .map((_, i) => (rng() < risk(g, i) ? i : -1))
      .filter((i) => i >= 0)
      .slice(0, 4);
    if (!g.incidents.length) g.incidents.push(Math.floor(rng() * 10));
  }
}
export function liveStats(g: Game) {
  const r = report(g);
  return {
    inside:
      g.phase === "open"
        ? Math.round(
            (r.visitors * (g.day - 1 + [0, 0.32, 0.68, 0.94, 1][g.period])) /
              g.days,
          )
        : g.phase === "close"
          ? r.visitors
          : 0,
    queue: Math.round(2 + 22 * risk(g, 1) + g.incidents.length * 4),
    score: Math.round(r.score),
    energy: Math.round(average(g.team.map((s) => s.energy))),
  };
}
