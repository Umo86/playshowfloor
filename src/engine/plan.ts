import type { Game, Item } from "./game.ts";
import { prices } from "../data/hall.ts";
export const width = (g: Game) =>
  Math.max(
    13,
    g.wing || 0,
    4 *
      Math.ceil(
        Math.sqrt(
          Math.max(
            g.gross / 28,
            (g.stands.length + g.items.filter((a) => a.id < 0).length + 6) *
              1.13,
          ),
        ) / 3,
      ) +
      1,
  );
export const key = (x: number, z: number) => x + z * 1000;
export function lane(n: number, x: number, z: number) {
  if (x <= 0 || z <= 0 || x >= n - 1 || z >= n - 1)
    return "Keep the perimeter fire lane and exits clear.";
  if (x % 4 === 0 || z % 4 === 0)
    return "The main aisle must stay at least 3 m wide.";
  return "";
}
export function issues(items: Item[], n: number) {
  const bad = new Map<number, string>(),
    used = new Map<number, Item>();
  for (const a of items) {
    if (a.plot) continue;
    const k = key(a.x, a.z),
      prev = used.get(k),
      why = lane(n, a.x, a.z);
    if (why) bad.set(a.id, why);
    if (prev) {
      bad.set(a.id, "Two objects overlap.");
      bad.set(prev.id, "Two objects overlap.");
    }
    used.set(k, a);
  }
  return bad;
}
export function heat(items: Item[], x: number, z: number) {
  return Math.max(
    0.12,
    ...items
      .filter((a) => [2, 3, 9].includes(a.k))
      .map((a) => 1 - Math.hypot(a.x - x, a.z - z) / 10),
  );
}
export function arrange(g: Game, auto = false) {
  const n = width(g),
    items: Item[] = auto ? [] : g.items.map((a) => ({ ...a })),
    taken = new Set(items.map((a) => key(a.x, a.z)));
  if (g.customPlan && !auto) return items;
  const cells: { x: number; z: number }[] = [];
  for (let z = 1; z < n; z++)
    for (let x = 1; x < n; x++)
      if (!lane(n, x, z) && !taken.has(key(x, z))) cells.push({ x, z });
  if (!items.length) {
    for (const [k, u, v] of [
      [9, 0.5, 0.95],
      [4, 0.4, 0.95],
      [2, 0.3, 0.24],
      [3, 0.78, 0.55],
      [11, 0.9, 0.1],
      [12, 0.08, 0.9],
    ]) {
      const dist = (a: { x: number; z: number }) =>
        Math.hypot(a.x - u * n, a.z - v * n);
      cells.sort((a, b) => dist(a) - dist(b));
      items.push({ ...cells.shift()!, k, id: -k, r: 0 });
    }
  }
  const present = new Set(items.map((a) => a.id));
  const ranked = cells
    .map((c) => ({ ...c, h: heat(items, c.x, c.z) }))
    .sort((a, b) => b.h - a.h);
  for (const s of g.stands) {
    if (present.has(s.id)) continue;
    const vacant = items.find((a) => a.id < -100 && a.k < 2);
    if (vacant) {
      vacant.id = s.id;
      vacant.k = s.shell ? 0 : 1;
      continue;
    }
    const cell = ranked.shift();
    if (cell)
      items.push({ x: cell.x, z: cell.z, k: s.shell ? 0 : 1, id: s.id, r: 0 });
  }
  return items;
}
export const planCost = (items: Item[]) =>
  items.reduce((a, x) => a + (x.id < -100 ? prices[x.k] : 0), 0);
export function condition(g: Game, a: Item, items: Item[]) {
  if (a.k > 1) return 0;
  if (a.id < 0) return a.k === 0 ? 0 : 1;
  return heat(items, a.x, a.z) < 0.23
    ? 4
    : g.stands.find((s) => s.id === a.id)?.paid
      ? 3
      : 2;
}
export function layoutBonus(g: Game) {
  const items = arrange(g),
    stands = items.filter((a) => a.id >= 0);
  if (!stands.length || !g.manual) return 0;
  const avg =
    stands.reduce((v, a) => v + heat(items, a.x, a.z), 0) / stands.length;
  return Math.max(-0.05, Math.min(0.1, (avg - 0.48) * 0.32));
}
