import type { Game, Item } from "./game.ts";
import { capacity } from "./formulas.ts";
import { arrange, heat, width } from "./plan.ts";
export type Plot = { number: number; w: number; d: number; rate: number };
export type Listing = Item & { plot: Plot };
export const listed = (a: Item): a is Listing => !!a.plot && a.id < 0;
export const code = (p: Plot) => "S" + String(p.number).padStart(3, "0");
export const sqm = (a: Listing) => a.plot.w * a.plot.d;
export const bounds = (a: Item) => {
  const w = a.plot?.w ?? 4,
    d = a.plot?.d ?? 4;
  return { left: a.x * 4 + 2 - w / 2, top: a.z * 4 + 2 - d / 2, w, d };
};
export function at(a: Item, left: number, top: number) {
  const { w, d } = bounds(a);
  return { ...a, x: (left + w / 2 - 2) / 4, z: (top + d / 2 - 2) / 4 };
}
export function overlaps(a: Item, b: Item) {
  const p = bounds(a),
    q = bounds(b);
  return (
    p.left < q.left + q.w &&
    q.left < p.left + p.w &&
    p.top < q.top + q.d &&
    q.top < p.top + p.d
  );
}
export function problem(a: Item, items: Item[], n: number) {
  const { w, d, left, top } = bounds(a);
  if (
    ![w, d, left, top].every(Number.isInteger) ||
    w < 2 ||
    d < 2 ||
    w > 12 ||
    d > 12
  )
    return "Use whole metres from 2 to 12.";
  if (
    a.plot &&
    (!Number.isFinite(a.plot.rate) ||
      a.plot.rate <= 0 ||
      !Number.isSafeInteger(Math.round(a.plot.rate * 100) * w * d) ||
      Math.abs(a.plot.rate * 100 - Math.round(a.plot.rate * 100)) > 1e-6)
  )
    return "Enter a positive price with up to two decimal places.";
  if (left < 4 || top < 4 || left + w > (n - 1) * 4 || top + d > (n - 1) * 4)
    return "Keep the perimeter clear.";
  if (
    left % 16 < 4 ||
    top % 16 < 4 ||
    (left % 16) + w > 16 ||
    (top % 16) + d > 16
  )
    return "Keep the dark aisles clear.";
  if (items.some((b) => a.id !== b.id && overlaps(a, b)))
    return "That space is already occupied.";
  return "";
}
export function draft(g: Game) {
  let serial = g.nextPlot;
  return arrange(g).map((a) =>
    a.id === -500
      ? {
          ...a,
          plot: { number: serial++, w: 3, d: 4, rate: g.price },
          x: a.x - 0.125,
        }
      : a,
  );
}
export const standCost = 520;
export const nextPlotNumber = (g: Game, items: Item[]) =>
  Math.max(g.nextPlot, ...items.map((item) => (item.plot?.number ?? 0) + 1));

export function fee(g: Game, items: Item[]) {
  const prev = new Set(g.items.map((a) => a.id));
  return items.filter((a) => listed(a) && !prev.has(a.id)).length * standCost;
}
export function remaining(g: Game, items: Item[]) {
  return (
    capacity(g.gross) -
    g.stands.reduce((v, s) => v + s.size, 0) -
    items.filter(listed).reduce((v, a) => v + sqm(a), 0)
  );
}

// Preview only. The editor appends the batch as a single undoable change.
// Four-metre grid cells never overlap each other. Check the user's existing
// pieces at their exact sizes, including custom stands between grid lines.
export function fillSpace(g: Game, items: Item[], rate: number): Listing[] {
  const limit = Math.floor(
    Math.min(remaining(g, items) / 16, (g.cash - fee(g, items)) / standCost),
  );
  if (g.phase !== "plan" || limit < 1) return [];
  const n = width(g);
  const first = nextPlotNumber(g, items);
  const cells = [];
  for (let z = 1; z < n - 1; z++) {
    for (let x = 1; x < n - 1; x++) {
      const item = {
        id: -1000 - first,
        k: 0,
        r: 0,
        x,
        z,
        plot: { w: 4, d: 4, rate, number: first },
      };
      if (!problem(item, items, n))
        cells.push({ item, score: heat(items, x, z) });
    }
  }
  // Give the first stands the best visitor traffic when funds are limited.
  return cells
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }, i) => {
      const number = first + i;
      return { ...item, id: -1000 - number, plot: { ...item.plot, number } };
    });
}

export function check(g: Game, items: Item[]) {
  if (g.phase !== "plan") return "Planning has ended.";
  if (!g.customPlan && !items.some(listed))
    return "Add a stand before publishing.";
  if (fee(g, items) > g.cash && fee(g, items) > 0)
    return "Not enough cash for these stands.";
  if (remaining(g, items) < 0)
    return "Exceeds your leased area. Reduce the size or expand.";
  if (new Set(items.map((a) => a.id)).size !== items.length)
    return "Duplicate stand.";
  for (const a of arrange(g).filter((a) => a.id >= 0)) {
    const b = items.find((b) => a.id === b.id);
    if (
      !b ||
      b.x !== a.x ||
      b.z !== a.z ||
      JSON.stringify(a.plot) !== JSON.stringify(b.plot)
    )
      return "Booked stands are locked.";
  }
  for (const a of items) {
    const error = problem(a, items, width(g));
    if (error) return error;
  }
  return "";
}
export function publish(g: Game, items: Item[]) {
  if (check(g, items)) return false;
  const cost = fee(g, items);
  g.cash -= cost;
  g.cost += cost;
  g.floorCost += cost;
  g.items = structuredClone(items);
  g.customPlan = true;
  g.manual = true;
  g.nextPlot = nextPlotNumber(g, items);
  g.feed.unshift(
    "Plan published · " + items.filter(listed).length + " available to Sales",
  );
  g.feed.length = Math.min(14, g.feed.length);
  return true;
}
