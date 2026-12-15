import type { Game, Item } from "./game.ts";

export const cycle = 7;
export function workPlan(g: Game, items: Item[]) {
  const stands = items.filter((a) => a.id >= 0);
  const count = stands.length;
  const removing = g.phase === "close";
  const split = Math.ceil(count * 0.7);
  const start = g.simple
    ? removing
      ? count
      : 0
    : removing
      ? g.period === 1
        ? count
        : count - split
      : Math.ceil((count * (g.day - 1)) / 3);
  const end = g.simple
    ? removing
      ? 0
      : count
    : removing
      ? g.period === 1
        ? count - split
        : 0
      : Math.ceil((count * g.day) / 3);
  const jobs =
    g.phase === "open" || g.phase === "plan"
      ? []
      : stands.slice(Math.min(start, end), Math.max(start, end));
  if (removing) jobs.reverse();
  const gate = items.find((a) => a.k === 9);
  if (gate)
    jobs.sort(
      (a, b) =>
        Number(Math.hypot(a.x - gate.x, a.z - gate.z) < 2.3) -
        Number(Math.hypot(b.x - gate.x, b.z - gate.z) < 2.3),
    );
  const crews = Math.max(1, Math.ceil(jobs.length / 6));
  return {
    jobs,
    crews,
    removing,
    duration: cycle * Math.ceil(jobs.length / crews),
    fixed: Math.min(start, end),
  };
}
export type Plan = ReturnType<typeof workPlan>;
export function prioritize(plan: Plan, id: number, time: number) {
  const firstWaiting = (Math.floor(time / cycle) + 1) * plan.crews;
  const index = plan.jobs.findIndex((a) => a.id === id);
  if (index < firstWaiting) return false;
  const [job] = plan.jobs.splice(index, 1);
  plan.jobs.splice(firstWaiting, 0, job);
  return true;
}
// The route stays on four-metre grid lines. Opposing traffic keeps to separate sides.
export function route(i: number, n: number, time: number) {
  const cells = (n - 1) / 4;
  const x = 4 * ((i * 7 + Math.floor(i / 3)) % (cells - 1));
  const z = 4 * ((i * 3 + Math.floor(i / 5)) % (cells - 1));
  const w = 4 * Math.min(2 + (i % 3), cells - x / 4);
  const h = 4 * Math.min(2 + ((i >> 1) % 3), cells - z / 4);
  const length = 2 * (w + h);
  const speed = 0.54 + (i % 7) * 0.054;
  const lap = length / speed;
  const t = (time + i * 7.713) % (lap + 3);
  const walk = t < lap;
  const reverse = i % 2 === 0;
  const lane = reverse ? -0.175 : 0.175;
  const u = (Math.min(t, lap) * speed + (i % 2 ? w / 2 : w + h / 2)) % length;
  const d = reverse ? length - u : u;
  const side = d < w ? 0 : d < w + h ? 1 : d < 2 * w + h ? 2 : 3;
  const px = side === 0 ? d : side === 1 ? w : side === 2 ? 2 * w + h - d : 0;
  const pz = side === 0 ? 0 : side === 1 ? d - w : side === 2 ? h : length - d;
  const angle = ((1 - side) * Math.PI) / 2 + (reverse ? Math.PI : 0);
  return {
    x: x + lane + px * (1 - (2 * lane) / w),
    z: z + lane + pz * (1 - (2 * lane) / h),
    angle: walk ? angle : angle + Math.PI / 2,
    walk,
    speed,
  };
}
