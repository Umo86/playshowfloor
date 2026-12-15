import { finishGesture } from "./wellbeing.ts";
import { limitLevels } from "./personality.ts";
import type { Game, Staff } from "./game.ts";
import { clamp } from "./formulas.ts";
import { rules } from "../data/config.ts";
export type Point = [number, number];
export function path(start: Point, end: Point, up: number[]): Point[] {
  const blocked = (x: number, z: number) =>
    Math.abs(x) > 5.4 ||
    z > 3.97 ||
    z < -2.7 ||
    ((Math.abs(z + 1.31) < 0.82 || Math.abs(z - 1.31) < 0.82) &&
      x > -4.1 &&
      x < 1.6) ||
    (x > 2.08 && z > 2.98) ||
    (up.includes(2) && Math.hypot(x - 3.64, z - 0.44) < 1.32) ||
    (up.includes(0) && Math.abs(z + 1.2) < 0.79 && x > 2.45) ||
    (up.includes(4) && x > 3.68 && z > -0.92 && z < 2.94) ||
    (up.includes(3) && x < -4.52 && z > -1.6 && z < 2.6);
  const round = ([x, z]: Point): Point => [
    Math.round(x * 2) / 2,
    Math.round(z * 2) / 2,
  ];
  const q = [round(start)],
    via = new Map<string, Point | null>([[q[0].join(), null]]);
  const target = round(end).join();
  for (let i = 0; i < q.length; i++) {
    const p = q[i];
    if (p.join() === target) {
      const route: Point[] = [];
      let v: Point | null = p;
      while (v) {
        route.unshift(v);
        v = via.get(v.join()) ?? null;
      }
      return route;
    }
    for (const [dx, dz] of [
      [0, 0.5],
      [0.5, 0],
      [-0.5, 0],
      [0, -0.5],
    ]) {
      const v: Point = [p[0] + dx, p[1] + dz];
      if (!blocked(...v) && !via.has(v.join())) {
        q.push(v);
        via.set(v.join(), p);
      }
    }
  }
  return [start];
}
export function activity(s: Staff, week: number) {
  return (s.id + week) % 5;
}
export function tick(g: Game, seconds: number) {
  const end = Math.min(rules.seconds, g.clock + seconds);
  for (let i = g.clock + 1; i <= end; i++)
    for (const s of g.team) {
      if (finishGesture(s) || s.wait || s.off) continue;
      const k = activity(s, g.week);
      for (let j = 0; j < 5; j++)
        s.needs[j] = clamp(
          s.needs[j] -
            (s.over ? 0.23 : 0.095) +
            (i === 18 && j === k ? (j === 3 ? 4 : 10) : 0),
        );
      if (i === 18) limitLevels(s);
    }
  for (const s of g.team) limitLevels(s);
  g.clock = end;
}
export const tasks = [
  "Taking five",
  "Putting the kettle on",
  "Comparing notes",
  "Finding a quiet corner",
  "Checking the planning wall",
];
export const destinations: Point[] = [
  [3, 2.5],
  [4, -2.5],
  [-1, 3.5],
  [-4.5, 0],
  [-3, -2.5],
];

export function frameClock(
  previous: number,
  clock: number,
  speed: number,
  dt: number,
) {
  if (!speed) return previous;
  return Math.max(
    previous,
    Math.min(
      clock + speed,
      previous +
        Math.min(dt, 0.08) * speed +
        Math.max(0, clock - previous) * Math.min(1, dt * 6),
    ),
  );
}
