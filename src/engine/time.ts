import { type Game, log } from "./game.ts";
import { advanceGame } from "./live.ts";
import { editions, pace, type Edition } from "../data/editions.ts";
import { rules } from "../data/config.ts";
import { tick } from "./office.ts";
export const active = (g: Game) =>
  ["plan", "open", "build", "close"].includes(g.phase);
export const duration = (g: Game) =>
  g.phase === "plan" ? pace.day * pace.weekDays : pace.day / pace.periods;
export function elapse(g: Game, seconds: number) {
  while (active(g) && seconds > 0 && g.card < 0 && !g.incidents.length) {
    const span = duration(g),
      amount = Math.min(span - g.elapsed, seconds);
    g.elapsed += amount;
    seconds -= amount;
    if (g.phase === "plan")
      tick(g, Math.floor((g.elapsed / span) * rules.seconds) - g.clock);
    if (g.elapsed < span) break;
    g.elapsed = 0;
    advanceGame(g);
    if (g.cash < 0 && g.mode !== 2 && !g.loan && g.phase === "plan") {
      g.running = false;
      break;
    }
    if (g.phase === "build" && g.period === 0 && g.day === 1) break;
  }
  if (!active(g)) g.running = false;
}
export function skip(
  g: Game,
  edition: Edition,
  kind: "day" | "week" | "decision" | "period",
) {
  if (!editions[edition].fast || g.card >= 0 || !active(g)) return;
  if (kind === "day") {
    if (g.phase === "plan") elapse(g, pace.day - (g.elapsed % pace.day));
    else elapse(g, pace.day - g.period * duration(g) - g.elapsed);
  } else {
    g.elapsed = 0;
    advanceGame(g, kind === "decision");
  }
}
export function catchUp(g: Game, now: number) {
  if (
    g.running &&
    g.stamp &&
    now > g.stamp &&
    active(g) &&
    g.card < 0 &&
    !g.incidents.length
  ) {
    const seconds = Math.floor((now - g.stamp) / 1000);
    elapse(g, seconds);
    if (seconds >= 60)
      log(
        g,
        "The team worked while you were away. Decisions and radio calls wait for you.",
      );
  }
  g.stamp = now;
}
export function remaining(g: Game) {
  const left = duration(g) - g.elapsed;
  const s = g.phase === "plan" ? pace.day - (g.elapsed % pace.day) : left;
  return [Math.floor(s / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
