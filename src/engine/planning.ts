import { holidayWeek } from "./calendar.ts";
import { income, fillPlot } from "./tycoon.ts";
import { beginSite } from "./show.ts";
import { briefing } from "./director.ts";
import { weekly, type Game, log } from "./game.ts";
import { firms } from "../data/people.ts";
export function week(g: Game, run = false) {
  if (g.phase !== "plan" || g.replacement || briefing(g)) return;
  do {
    income(g);
    weekly(g);
    fillPlot(g);
    g.elapsed = 0;
    if ((g as Game).phase === "lost") return;
    if (!g.week) {
      beginSite(g);
      g.running = false;
      return;
    }
    if (g.week === holidayWeek(g) - 2) {
      const holiday = g.rulings.find(
        (r) => r.week === holidayWeek(g) && r.choice === 2,
      );
      const s = g.team.find((s) => s.id === holiday?.staffId);
      if (s) {
        s.off = true;
        s.away = "On holiday";
        s.note = "Taking the rearranged family trip.";
      }
    }
    const decision = briefing(g);
    log(g, decision ? "Decision needed · " + decision.title : lead(g));
    if (decision) return;
  } while (run && g.cash >= 0 && !g.team.some((s) => s.off || s.energy < 30));
}
export function lead(g: Game) {
  const firm = firms[(g.seed + g.week) % firms.length];
  return [
    firm + " is asking about a corner stand.",
    firm + " will review the quote next week.",
    firm + " is comparing your forecast with other shows.",
  ][g.week % 3];
}
