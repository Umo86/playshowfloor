import { supplierBrief, supplierSelection } from "./suppliers.ts";
import { sideEventBrief } from "./sideEvents.ts";
import { lifeBrief, handleLife, isLifeKind } from "./life.ts";
import { shortBrief } from "./shortShow.ts";
import { businessBrief, applyBusiness } from "./business.ts";
import { conductCase, handleCase } from "./hr.ts";
import { holidayWeek } from "./calendar.ts";
import { seasonBrief } from "../data/briefings.ts";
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
  if (g.replacement || resolved(g)) return;
  if (isLifeKind(g.business.call)) return lifeBrief(g);
  const business = businessBrief(g);
  if (g.phase === "plan" && !business) {
    if (g.week === (g.planningWeeks === 52 ? 31 : 21))
      return { ...supplierBrief(g), kind: "suppliers" };
    if (g.week === (g.planningWeeks === 52 ? 18 : 13))
      return { ...sideEventBrief(g), kind: "programme" };
  }
  if (g.simple) return shortBrief(g, business);
  if (business) return business;
  if (["build", "open", "close", "post"].includes(g.phase)) return siteIssue(g);
  if (g.phase !== "plan") return;
  if (g.planningWeeks === 26 && g.week === 26) return seasonBrief(g);
  const issue = staffIssue(g);
  if (issue) return issue;
  if (g.week === 52) return kickoff;
  if (g.week === 51)
    return followUps[g.rulings.find((r) => r.week === 52)?.choice ?? 2];
  if (g.week === 1) return finalBrief;
  const hr = conductCase(g);
  if (hr) return hr;
  // The launch has a fixed tutorial. Later shows draw from eligible cases for this week.
  if (g.planningWeeks === 26 && [22, 20, 16, 12, 8, 5, 3].includes(g.week)) {
    const deck = cards.flatMap((c, id) =>
      eligible(g, c) &&
      !g.rulings.some((r) => r.title === c.title) &&
      (id !== 0 || g.stands.length >= 2) &&
      (id !== 77 || g.spent[0] >= g.budgets[0])
        ? [id]
        : [],
    );
    if (deck.length) {
      const id = deck[(g.seed + g.week * 17) % deck.length];
      return request(
        id,
        [0, 66, 67, 72, 81, 85, 86, 87, 89].includes(id)
          ? 0
          : [6, 68, 71, 84].includes(id)
            ? 2
            : 1,
      );
    }
  }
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
export function rule(g: Game, index: number, custom?: number[]) {
  const b = briefing(g);
  if (
    !b?.choices[index] ||
    (custom &&
      (b.kind !== "suppliers" ||
        custom.length !== 6 ||
        !Array.from(custom).every((x) => x === 0 || x === 1)))
  )
    return false;
  const picks =
    b.kind === "suppliers"
      ? (custom?.slice() ?? Array(6).fill(index))
      : undefined;
  const contract = picks ? supplierSelection(g, picks) : undefined;
  const c = contract?.choice ?? b.choices[index];
  const stand = ["withdrawal", "invoice"].includes(g.business.call)
    ? g.stands.find((a) => a.id === g.business.target)
    : undefined;
  // The allowance already runs through weekly operations. Record the difference
  // as an expense or rebate so a saving never inflates show revenue.
  if (contract) {
    g.cash += c.cash;
    g.cost -= c.cash;
  } else if (b.kind === "programme") money(g, c.cash);
  else if (isLifeKind(g.business.call)) handleLife(g, index);
  else if (b.source) applyBusiness(g, index, c.cash);
  else money(g, c.cash);
  if (g.phase === "build" && g.day === 1) g.business.freight = 0;
  g.reach += c.visitors;
  if (
    c.renew ||
    (!g.simple && g.phase === "post" && g.period === 3 && index === 2)
  )
    g.push = 2;
  else g.bonus += c.score;
  for (const s of g.team) {
    if (s.wait || s.off) continue;
    if (s.id === c.leave) {
      s.off = true;
      s.away = g.week === holidayWeek(g) ? "On holiday" : "Recovery leave";
      s.note = s.away;
      continue;
    }
    s.morale = clamp(s.morale + c.mood);
    s.energy = clamp(s.energy + (c.energy ?? 0));
    if (s.dep === b.department)
      s.note = "The director’s call was “" + c.label + "”.";
  }
  if (b.hr !== undefined) handleCase(g, b.hr, index);
  g.rulings.push({
    week: g.week,
    stage: stage(g),
    staffId: b.hr ?? c.leave ?? c.deferred,
    standId: stand?.id,
    kind: b.kind,
    contract: contract?.quote,
    picks,
    choice: index,
    title: b.title,
    label: c.label,
    outcome: c.outcome,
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
