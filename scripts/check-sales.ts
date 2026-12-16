// Run with node --import tsx scripts/check-sales.ts. Isolate trading performance
// by fixing the qualified accounts, stand inventory, readiness and CEO policy.
import * as S from "../src/sunset/simulation.ts";
import * as A from "../src/sunset/sales.ts";

import assert from "node:assert/strict";
const samples = 1000;
const demand = new Map<number, number>();
for (const [profile, ids] of [
  ["James", [2]],
  ["Emily", [1]],
  ["Mixed", [1, 2]],
  ["Exhausted James", [2]],
] as const) {
  let won = 0,
    lost = 0,
    zeroDays = 0,
    contribution = 0,
    discounts = 0;
  for (let seed = 1; seed <= samples; seed++) {
    const g = S.freshCareer(false, seed);
    for (const id of ids) {
      S.hire(g, id);
      g.staff[id].levels = profile.startsWith("Exhausted")
        ? [33, 50, 38, 52, 79]
        : [80, 80, 80, 80, 20];
    }
    g.step = 6;
    g.plan = S.layout(1, 350);
    for (let day = 1; day <= 5; day++) {
      const count = g.sales.deals.length;
      g.day = day;
      for (let h = 9; h < 17; h++) {
        g.hour = h;
        g.elapsed = (day - 1) * 24 + h - 9;
        A.salesMarketing(g, 100);
        A.salesHour(g);
        // Keep the same turnaround and terms across all seller comparisons.
        if (g.call === "salesOffer") A.salesResolve(g, 0);
      }
      if (count === g.sales.deals.length) zeroDays++;
    }
    A.closeSales(g);
    const sales = A.salesTotals(g);
    if (demand.has(seed))
      assert.equal(
        g.sales.generated,
        demand.get(seed),
        "Mismatched enquiry stream for " + seed,
      );
    else demand.set(seed, g.sales.generated);
    assert.equal(sales.won + sales.lost, g.sales.generated);
    won += sales.won;
    lost += sales.lost;
    discounts += sales.discounts;
    const payroll = S.team(g).reduce(
      (total, p) => total + (p.pay * 1.17 * 5) / 364,
      0,
    );
    contribution += sales.margin - payroll;
  }
  console.log({
    profile,
    seeds: samples,
    wonPerEdition: won / samples,
    lostPerEdition: lost / samples,
    winShare: won / (won + lost),
    zeroSaleDays: zeroDays / (5 * samples),
    discounts: discounts / samples,
    meanNetContribution: contribution / samples,
  });
}
