import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

import { batch, figureParts } from "./FloorFigures";
import { route } from "./engine/floor";
import { names } from "./data/people";
import { ui } from "./store";
import { type Game } from "./engine/game";
const count = 160;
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
  const total = g.low ? 88 : count;
  const figures = useMemo(() => batch(total * figureParts), [total]);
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
