import React from "react";
import { type Game } from "./engine/game";
import { edit, panel, pro } from "./store";
const tips = [
  "You have 52 weeks. One week takes 40 seconds. Tap a colleague to lend a hand or skip to the weekly report.",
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
  if (!g.tutorial || g.week < 48) return null;
  return (
    <aside className="tip">
      <b>Pat · Operations</b>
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
