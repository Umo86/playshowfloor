import {
  kickoff,
  followUps,
  finalBrief,
  schedule,
  request,
  type Briefing,
} from "../data/briefings.ts";
import { cards } from "../data/cards.ts";
import { eligible } from "./live.ts";
import { type Game, log, money, roundState, sold } from "./game.ts";
import { clamp, capacity } from "./formulas.ts";
export function briefing(g: Game): Briefing | undefined {
  if (g.phase !== "plan" || g.rulings.some((r) => r.week === g.week)) return;
  if (g.week === 52) return kickoff;
  if (g.week === 51)
    return followUps[g.rulings.find((r) => r.week === 52)?.choice ?? 2];
  if (g.week === 1) return finalBrief;
  for (const [id, d] of schedule[g.week] ?? []) {
    if (!eligible(g, cards[id]) || (id === 0 && g.stands.length < 2)) continue;
    if (id === 67)
      return {
        department: d,
        title: "How much can we promise?",
        text: "The board wants a visitor forecast. Marketing has early registrations, Sales has a bigger number and both have brought slides.",
        choices: cards[id].choices,
      };
    if (id === 77 && g.spent[0] < g.budgets[0]) continue;
    return request(id, d);
  }
}
export function rule(g: Game, index: number) {
  const b = briefing(g),
    c = b?.choices[index];
  if (!b || !c) return false;
  money(g, c.cash);
  g.reach += c.visitors;
  g.bonus += c.score;
  for (const s of g.team) {
    if (s.wait || s.off) continue;
    s.morale = clamp(s.morale + c.mood);
    s.energy = clamp(s.energy + (c.energy ?? 0));
    if (s.dep === b.department)
      s.note = "The director’s call was “" + c.label + "”.";
  }
  g.rulings.push({
    week: g.week,
    choice: index,
    title: b.title,
    label: c.label,
  });
  log(g, "Week " + g.week + " · " + b.title + " — " + c.label);
  roundState(g);
  return true;
}
export function directorSummary(g: Game) {
  return (
    g.stands.length +
    " stands · " +
    Math.round((100 * sold(g)) / capacity(g.gross)) +
    "% filled · " +
    Math.round(g.regs).toLocaleString("en-GB") +
    " registered"
  );
}
