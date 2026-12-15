import React from "react";
import { goal } from "./engine/tycoon";
import { followUp } from "./engine/business";
import { staffName, type Game } from "./engine/game";
import { edit, panel } from "./store";
const tips = [
  "One week takes 40 seconds. Play until a decision comes in or jump straight to the next one.",
  "Only 48% of the hall is sellable. Visitors insist on having somewhere to walk.",
  "Check Finance. A signed stand pays a quarter now and the rest at week 12.",
  "Sales and Operations share a floor. A cup of tea costs less than replacing a floor manager.",
  "Run to next decision stops at the next milestone. Time enough for tea.",
];
export { Portrait } from "./Portrait";
export function Pat({ g }: { g: Game }) {
  if (g.cash < 0 && g.mode !== 2)
    return (
      <button className="tip" onClick={() => panel("Inbox")}>
        Overdrawn · {g.red}/4 weeks below −£50,000.{" "}
        {g.loan ? "Loan drawn." : "Review loan"}
      </button>
    );
  if (!g.tutorial || g.week < 48) {
    if (g.week > 47) return null;
    const tired = g.team.find(
      (s) =>
        !s.wait &&
        !s.off &&
        (s.energy < 40 || s.morale < 35 || s.pressure > 65),
    );
    const next = goal(g),
      gap = next - g.stands.length;
    const promise = followUp(g).find(
      (v) => v.includes("due") || v.includes("Host buyers"),
    );
    const amount = (n: number) => "£" + n.toLocaleString("en-GB");
    const hint = tired
      ? staffName(tired) + " needs a check-in"
      : promise
        ? promise
        : gap > 0
          ? gap +
            " more " +
            (gap === 1 ? "stand" : "stands") +
            " for " +
            amount(2000 * (g.growth + 1))
          : "";
    if (!hint) return null;
    return (
      <button
        className="tip pulseNote"
        onClick={() => panel(tired ? "Team" : promise ? "Finance" : "Inbox")}
      >
        <b>{tired ? "Team" : promise ? "Commitments" : "Sales target"} ↗</b>
        <span>{hint}</span>
      </button>
    );
  }
  return (
    <aside className="tip">
      <b>Julie · Show producer</b>
      <p>{tips[52 - g.week]}</p>
      <button onClick={() => edit({ tutorial: false })}>Skip tips</button>
    </aside>
  );
}
let audio: AudioContext | undefined;
export function sound() {
  if (!audio) audio = new AudioContext();
  const c = audio,
    s = c.createOscillator(),
    v = c.createGain();
  s.frequency.value = 523.25;
  s.type = "sine";
  s.connect(v);
  v.connect(c.destination);
  v.gain.setValueAtTime(0.055, c.currentTime);
  v.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.19);
  s.start();
  s.stop(c.currentTime + 0.2);
}
