import { initial, sign, candidate, report } from "../src/engine/game.ts";
import { advanceGame, decide, dispatch } from "../src/engine/live.ts";
import { types } from "../src/data/config.ts";
export function simulate(
  seed: number,
  type: number,
  strategy: number,
  events: boolean,
) {
  const g = initial(seed);
  g.type = type;
  g.price = types[type].reference;
  if (strategy === 1) g.team.push(candidate(23, 0, 60));
  if (strategy === 2) g.price *= 1.25;
  if (strategy === 3) g.price *= 0.8;
  sign(g);
  let minimum = g.cash;
  while (g.phase !== "results" && g.phase !== "lost") {
    if (g.card >= 0) decide(g, 0);
    for (const i of [...g.incidents]) {
      const s = g.team.find((s) => !s.busy && !s.off);
      if (s) dispatch(g, s.id, i);
    }
    advanceGame(g, true, events);
    minimum = Math.min(minimum, g.cash);
  }
  return { profit: report(g).profit, minimum };
}
const count = Number(process.env.COUNT || 300);
for (const strategy of [0, 1, 2, 3]) {
  const rows = types.map((t, i) => {
    const games = Array.from({ length: count }, (_, s) =>
      simulate(s + 1, i, strategy, true),
    );
    return [
      t.name,
      Math.round((games.filter((a) => a.profit > 0).length / count) * 100),
      Math.round(games.reduce((a, b) => a + b.profit, 0) / count),
      Math.round(games.reduce((a, b) => a + b.minimum, 0) / count),
    ];
  });
  console.log(
    ["Standard", "Fourth salesperson", "Premium price", "Discount"][strategy],
    "type / win % / mean profit / mean cash low",
    rows,
  );
}
