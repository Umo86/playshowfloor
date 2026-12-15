import { stage, resolved, siteIssue, staffIssue } from "./show.ts";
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
  if (resolved(g)) return;
  if (["build", "open", "close", "post"].includes(g.phase)) return siteIssue(g);
  if (g.phase !== "plan") return;
  const issue = staffIssue(g);
  if (issue) return issue;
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
  if (g.phase === "post" && g.period === 3 && index === 2) g.push = 2;
  else g.bonus += c.score;
  for (const s of g.team) {
    if (s.wait || s.off) continue;
    if (s.id === c.leave) {
      s.off = true;
      s.away = g.week === 36 ? "On holiday" : "Recovery leave";
      s.note = s.away;
      continue;
    }
    s.morale = clamp(s.morale + c.mood);
    s.energy = clamp(s.energy + (c.energy ?? 0));
    if (s.dep === b.department)
      s.note = "The director’s call was “" + c.label + "”.";
  }
  g.rulings.push({
    week: g.week,
    stage: stage(g),
    staffId: c.leave ?? c.deferred,
    choice: index,
    title: b.title,
    label: c.label,
  });
  log(g, stage(g) + " · " + b.title + " — " + c.label);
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
