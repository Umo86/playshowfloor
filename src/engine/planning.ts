import { briefing } from "./director.ts";
import { weekly, settle, type Game, log } from "./game.ts";
import { firms } from "../data/people.ts";
export function week(g: Game, run = false) {
  if (g.phase !== "plan" || briefing(g)) return;
  do {
    weekly(g);
    g.elapsed = 0;
    if ((g as Game).phase === "lost") return;
    if (!g.week) {
      settle(g);
      g.running = false;
      return;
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
    firm + " is comparing the visitor forecast with last year’s figures.",
  ][g.week % 3];
}
