import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { batch, figureParts } from "./FloorFigures";
import { route } from "./engine/floor";
import { names } from "./data/people";
import { ui } from "./store";
import { type Game } from "./engine/game";
import { arrange } from "./engine/plan";
import type { Item } from "./engine/game";
const count = 216; // Group buyers and reps in pairs by the open side of booked stands.
export function conversations(items: Item[], n: number, limit: number) {
  const pairs: { x: number; z: number; id: number }[] = [];
  for (const a of items) {
    if (a.id < 0) continue;
    const depth = (a.plot?.d ?? 4) / 8;
    const edge = a.z + depth + 0.5;
    if (edge % 4 !== 0 || edge > n - 1) continue;
    if (pairs.some((p) => Math.abs(p.x - a.x) < 0.77 && p.z === edge - 0.34))
      continue;
    pairs.push({ x: a.x, z: edge - 0.34, id: a.id });
  }
  return pairs
    .sort(
      (a, b) =>
        Math.hypot(a.x - n / 2, a.z - n / 2) -
        Math.hypot(b.x - n / 2, b.z - n / 2),
    )
    .slice(0, limit);
}

const activities = [
  "Looking for a supplier",
  "Queuing for a toastie",
  "Resting my feet",
  "Where are the toilets?",
  "Trying to read the map",
  "Collecting another tote bag",
];
export function Visitor({ id, g }: { id: number; g: Game }) {
  return (
    <>
      <h2>{names[id % names.length]}</h2>
      <p>{activities[(id + g.period) % 6]}</p>
      {["Supplier matches", "Food", "Rest", "Toilets", "Finding the way"].map(
        (n, i) => (
          <div className="line split" key={n}>
            {n}
            <progress
              max={100}
              value={(id * 13 + i * 17 + g.period * 11) % 100}
            />
          </div>
        ),
      )}
      <p>
        {g.incidents.length
          ? "“I could do with some help over here.”"
          : "“I only came for one meeting. I’ve got three bags.”"}
      </p>
    </>
  );
}

export function Crowd({
  n,
  g,
  clock,
}: {
  n: number;
  g: Game;
  clock: React.MutableRefObject<number>;
}) {
  const total = Math.min(
    g.low ? 88 : count,
    Math.max(16, Math.round((g.regs || 9000) / 30)),
  );
  const pairs = useMemo(
    () => conversations(arrange(g), n, g.low ? 12 : 42),
    [g.stands, g.items],
  );
  const figures = useMemo(
    () => batch((total + pairs.length * 2) * figureParts),
    [total, pairs],
  );
  React.useEffect(() => () => figures.dispose(), [figures]);
  useFrame(() => {
    const time = clock.current;
    for (let i = 0; i < total; i++) {
      const a = route(i, n, time);
      figures.person(
        i,
        a.x,
        a.z,
        a.angle,
        a.walk ? Math.sin(time * a.speed * 13 + i) : 0,
        false,
        a.walk ? 0 : 0.95 + 0.25 * Math.sin(time * 3 + i),
      );
    }
    for (const [j, p] of pairs.entries()) {
      const t = (time + j * 2.51) % 7;
      const shake = t > 4 && t < 6;
      const hand = shake
        ? 1.22 + 0.11 * Math.sin(t * 10)
        : 0.6 + 0.37 * Math.sin(t * 3);
      figures.person(
        total + j * 2,
        p.x - 0.2,
        p.z,
        Math.PI / 2,
        0,
        false,
        hand,
      );
      figures.person(
        total + j * 2 + 1,
        p.x + 0.2,
        p.z,
        -Math.PI / 2,
        0,
        false,
        shake ? hand : 0.18,
      );
    }
    figures.finish();
  });
  return (
    <primitive
      object={figures.mesh}
      onClick={(e: {
        delta: number;
        instanceId: number;
        stopPropagation: () => void;
      }) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        ui({
          selected: Math.floor(e.instanceId / figureParts),
          panel: "Visitor",
        });
      }}
    />
  );
}
