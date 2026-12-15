import React from "react";
import { type Game } from "./engine/game";
import { skin, hair, colours } from "./data/config";
import { edit, panel, pro } from "./store";
import { avatar } from "./models";
const tips = [
  "You have 52 weeks. One week takes 40 seconds. Tap a colleague to lend a hand or skip to the weekly report.",
  "Only 48% of the hall is sellable. Visitors insist on having somewhere to walk.",
  "Check Finance. A signed stand pays a quarter now and the rest at week 12.",
  "Sales and Operations share a floor. A cup of tea costs less than replacing a floor manager.",
  "Run to next decision stops at the next milestone. Time enough for tea.",
];
export function Portrait({ id, look }: { id: number; look?: number[] }) {
  const a = look?.length ? look : avatar(id);
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#f6d6a3" />
      <path d="M6 34Q20 17 34 34Q20 46 6 34" fill={colours[a[5]]} />
      <rect x="8" y="6" width="24" height="24" rx="9" fill={skin[a[1]]} />
      <path
        d="M8 18Q4 1 21 3Q36 3 32 17L25 11Q19 16 10 14Z"
        fill={hair[a[2]]}
      />
      <g fill="#251f1e">
        <circle cx="15" cy="18" r="1.5" />
        <circle cx="25" cy="18" r="1.5" />
      </g>
      <path
        d="M17 24Q20 26 23 24"
        stroke="#592e25"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
}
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
