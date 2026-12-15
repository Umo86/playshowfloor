import {
  random,
  capacity,
  marketing,
  chance,
  operations,
  results,
} from "../src/engine/formulas.ts";
import { initial, candidate } from "../src/engine/game.ts";
import { runningCosts, total } from "../src/engine/accounts.ts";
import { sizes, types } from "../src/data/config.ts";
export function baseline(
  seed: number,
  price = 350,
  sales = 3,
  budget = 100000,
) {
  const rng = random(seed),
    cap = capacity(5000),
    t = types[0];
  let sold = 0,
    n = 0,
    effective = 0,
    visitors = 0;
  for (let w = 52; w; w--) {
    const m = marketing(
      effective,
      budget / (w > 20 ? 64 : 40),
      120,
      budget,
      30,
      t.audience,
    );
    effective = m.effective;
    visitors = m.visitors;
    for (let i = 0; i < sales * 12; i++) {
      if (
        rng() <
        chance(60, 350, price, 30, m.registrations, cap, t.wanted, w, n, t.pool)
      ) {
        const s = sizes[Math.floor(rng() * 6)];
        if (s + sold <= cap) {
          sold += s;
          n++;
        }
      }
    }
  }
  const income = sold * price,
    o = operations(sold, 145000, 120, income),
    r = results(
      income,
      visitors,
      cap,
      sold,
      t.wanted,
      o.quality,
      price,
      350,
      30,
    );
  const company = initial(seed);
  company.team = [
    ...company.team.filter((s) => s.dep !== 0),
    ...Array.from({ length: sales }, (_, i) => candidate(i, 0, 60)),
  ];
  return {
    sold,
    visitors,
    profit:
      income +
      r.sponsorship -
      135000 -
      total(runningCosts(company)) * 52 -
      budget -
      145000 -
      o.refunds -
      o.emergencyCost,
    score: r.exhibitorScore,
  };
}
for (const [name, p, s, b] of [
  ["Baseline", 350, 3, 100000],
  ["Discount", 280, 3, 100000],
  ["Premium", 420, 3, 100000],
  ["Extra sales", 350, 4, 100000],
  ["Lean marketing", 350, 3, 50000],
] as const) {
  const games = Array.from({ length: 300 }, (_, i) => baseline(i + 1, p, s, b));
  console.log(
    name,
    Object.fromEntries(
      (Object.keys(games[0]) as (keyof (typeof games)[0])[]).map((k) => [
        k,
        Math.round(games.reduce((a, g) => a + g[k], 0) / 300),
      ]),
    ),
    "wins",
    games.filter((g) => g.profit > 0).length + "/300",
  );
}
