import { weekly, settle, type Game, log } from "./game.ts";
import { firms } from "../data/people.ts";
export function week(g: Game, run = false) {
  if (g.phase !== "plan") return;
  do {
    weekly(g);
    g.elapsed = 0;
    if ((g as Game).phase === "lost") return;
    if (!g.week) {
      settle(g);
      g.running = false;
      return;
    }
    log(g, lead(g));
  } while (
    run &&
    g.cash >= 0 &&
    ![48, 40, 36, 26, 20, 12, 6, 1].includes(g.week) &&
    !g.team.some((s) => s.off || s.energy < 30)
  );
}
export function lead(g: Game) {
  const firm = firms[(g.seed + g.week) % firms.length];
  return [
    firm + " is asking about a corner stand.",
    firm + " will review the quote next week.",
    firm + " is comparing the visitor forecast with last year’s figures.",
  ][g.week % 3];
}
