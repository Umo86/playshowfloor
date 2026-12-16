import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import * as Ops from "../src/sunset/ops.ts";

const standard = [1, 1, 1, 1, 1, 1];
function crew(seed = 11) {
  const g = S.freshCareer(false, seed);
  S.hire(g, 6);
  g.hour = 11;
  g.step = 6;
  S.post(g, "fixture", "Signed income", 200000);
  return g;
}
function rush(id: string, lines = [2400]): Ops.Extra {
  return { id, root: "artwork", supplier: 1, title: "Rush printing", lines };
}

test("Ops signs a negotiated £30,400 scope once and pays the 30% deposit", () => {
  const g = crew();
  const original = S.totals(g);
  assert.equal(Ops.opsAllowance(g), 75000);
  Ops.opsTick(g);
  // Hold all other bids at list price to isolate the contractor example.
  for (let i = 1; i < 6; i++) g.ops.offers[i][1].price = S.quote(i, 1);
  assert.equal(Ops.opsPrice(g, 0, 1), 30400);
  assert.equal(S.totals(g).forecast - original.forecast, 1600);
  assert.equal(S.totals(g).balance, original.balance);
  assert.ok(Ops.contractOps(g, standard));
  assert.ok(!Ops.contractOps(g, standard));
  assert.equal(Ops.opsAllowance(g), 0);
  const row = g.ledger.find((r) => r.key === "bid0")!;
  assert.deepEqual(
    [row.value, row.paid, row.value - row.paid],
    [-30400, -9120, -21280],
  );
  assert.equal(S.totals(g).forecast - original.forecast, 1600);
  assert.equal(S.totals(g).revenue, original.revenue);
  const baseline = S.totals(g).balance;
  assert.ok(Ops.raiseExtra(g, rush("rush")));
  assert.ok(Ops.openOps(g));
  const saved = JSON.stringify(g);
  const preview = S.impact(g, 0);
  assert.equal(preview.cash, -2400);
  assert.equal(preview.profit, -2400);
  assert.equal(saved, JSON.stringify(g));
  const restored = S.parseCareer(saved);
  assert.deepEqual(Ops.opsQuestion(g), Ops.opsQuestion(restored));
  assert.ok(S.resolve(restored, "ops", 0));
  assert.ok(!S.resolve(restored, "ops", 0));
  assert.ok(!Ops.raiseExtra(restored, rush("rush")));
  assert.equal(Ops.opsSummary(restored).variance, 800);
  assert.equal(Ops.opsSummary(restored).remaining, 5000);
  assert.equal(S.totals(restored).balance, baseline - 2400);
  assert.equal(S.totals(restored).forecast - original.forecast, -800);
});

test("Supplier checks are seeded independently. Consultation or a different lead cannot reroll prices", () => {
  const g = crew();
  const seed = g.seed;
  Ops.opsTick(g);
  const offers = JSON.stringify(g.ops.offers);
  g.staff[6].away = 1;
  S.hire(g, 7);
  for (let i = 0; i < 8; i++) Ops.opsTick(g);
  assert.equal(g.seed, seed);
  assert.equal(JSON.stringify(g.ops.offers), offers);
  const restored = S.parseCareer(JSON.stringify(g));
  restored.hour = 15;
  Ops.opsTick(restored);
  assert.equal(restored.booked.length, 6);
  assert.equal(JSON.stringify(restored.ops.offers), offers);
});

test("Ops groups related extras, protects the reserve and flags losses", () => {
  for (const lines of [[400, 400, 400], [751]]) {
    const g = crew();
    Ops.raiseExtra(g, rush("split", lines));
    assert.ok(Ops.openOps(g));
    assert.equal(Ops.opsSummary(g).extras, 0);
  }
  const g = crew();
  Ops.raiseExtra(g, rush("one", [400]));
  assert.equal(Ops.opsSummary(g).remaining, 4600);
  Ops.raiseExtra(g, rush("two", [400]));
  assert.ok(Ops.openOps(g));
  assert.equal(Ops.opsSummary(g).extras, 400);
  for (const reason of ["reserve", "forecast", "cash", "terms"]) {
    const sim = crew();
    if (reason === "reserve") sim.ops.reserve = 0;
    if (reason === "forecast")
      S.post(sim, "other", "Bill", 100 - S.totals(sim).forecast);
    if (reason === "cash") sim.capital = -199950;
    Ops.raiseExtra(sim, {
      ...rush("misc", [300]),
      reducedService: reason === "terms",
    });
    assert.ok(Ops.openOps(sim), reason);
    assert.equal(Ops.opsSummary(sim).extras, 0);
  }
});

test("A compulsory bill stays owed until paid and credits reduce expenses only", () => {
  const g = crew();
  const start = S.totals(g);
  Ops.raiseExtra(g, { ...rush("repeat", [900]), mandatory: true });
  assert.equal(S.totals(g).costs, 900);
  assert.equal(S.totals(g).balance, start.balance);
  assert.ok(Ops.openOps(g));
  assert.ok(Ops.resolveOps(g, 1));
  assert.equal(S.totals(g).balance, start.balance - 900);
  assert.ok(Ops.creditOps(g, "proof-1", "ops-extra-repeat", 600));
  assert.ok(!Ops.creditOps(g, "proof-1", "ops-extra-repeat", 600));
  assert.equal(S.totals(g).balance, start.balance - 300);
  assert.equal(S.totals(g).costs, 300);
  assert.equal(S.totals(g).revenue, start.revenue);
  assert.equal(Ops.opsSummary(g).credits, 600);
  assert.equal(Ops.opsSummary(g).variance, 300);
});

test("No qualified lead triggers cover, cash pressure requires approval, existing orders survive migration", () => {
  const g = crew();
  g.staff[6].away = 24;
  g.ops.reserve = 0;
  assert.equal(Ops.opsPerformance(g).qualifiedHours, 0);
  Ops.opsTick(g);
  assert.equal(g.ops.offers.length, 0);
  assert.ok(Ops.openOps(g));
  assert.ok(Ops.resolveOps(g, 0));
  assert.equal(Ops.opsPerformance(g).owner, -1);
  assert.equal(Ops.opsSummary(g).extras, 180);
  Ops.opsTick(g);
  assert.equal(Ops.opsAllowance(g), 75000);
  const cash = crew();
  cash.capital = -199990;
  assert.ok(!Ops.contractOps(cash, standard));
  assert.equal(cash.booked.length, 0);
  assert.ok(Ops.openOps(cash));
  assert.ok(Ops.resolveOps(cash, 0));
  assert.equal(S.totals(cash).balance, 10);
  assert.equal(S.totals(cash).costs, 75000);
  cash.phase = 1;
  const old = JSON.parse(JSON.stringify(cash));
  delete old.ops;
  Ops.migrateOps(old);
  assert.ok(old.ops.orders.every((o: { checked: boolean }) => o.checked));
  assert.deepEqual(old.ledger, cash.ledger);
});

test("Better staff save more and avoid more overruns under the same orders, seeds and load", () => {
  const trials = (strong: boolean) => {
    let savings = 0,
      extras = 0;
    for (let i = 1; i <= 120; i++) {
      const g = crew(i);
      g.staff[6].profile = strong ? [35, 5, 35, 15, 10] : [7, 38, 10, 10, 35];
      Ops.opsTick(g);
      Ops.contractOps(g, [0, 0, 0, 0, 0, 0]);
      g.phase = 1;
      for (const order of g.ops.orders) {
        Ops.checkDelivery(g, order);
        if (Ops.openOps(g)) Ops.resolveOps(g, 0);
      }
      const before = JSON.stringify(g.ledger);
      for (const order of g.ops.orders) Ops.checkDelivery(g, order);
      assert.equal(before, JSON.stringify(g.ledger));
      savings += Ops.opsSummary(g).savings;
      extras += Ops.opsSummary(g).extras;
    }
    return { savings, extras };
  };
  const strong = trials(true),
    weak = trials(false);
  assert.ok(strong.savings > weak.savings);
  assert.ok(strong.extras < weak.extras);
});

test("Premium delivery includes labour recovery and never generates a second invoice", () => {
  let covered = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const g = crew(seed);
    Ops.contractOps(g, [2, 2, 2, 2, 2, 2]);
    g.phase = 1;
    Ops.checkDelivery(g, g.ops.orders[0]);
    if (Ops.opsSummary(g).prevented > 0) covered++;
    assert.equal(Ops.opsSummary(g).extras, 0);
    assert.equal(Ops.openOps(g), false);
  }
  assert.ok(covered > 0);
});

test("A signage change follows one path and return credits reduce only the AV balance", () => {
  for (const seed of [1, 2, 3]) {
    const g = crew(seed);
    Ops.contractOps(g, [0, 0, 0, 0, 0, 0]);
    g.phase = 1;
    Ops.checkDelivery(g, g.ops.orders[1]);
    if (seed === 2) {
      assert.ok(Ops.openOps(g));
      assert.equal(Ops.opsQuestion(g)[3][0][1], 2400);
      assert.ok(Ops.resolveOps(g, 1));
      assert.equal(Ops.opsSummary(g).extras, 650);
    }
    if (seed === 3) assert.equal(Ops.opsSummary(g).extras, 180);
    Ops.checkDelivery(g, g.ops.orders[1]);
    assert.ok(g.ops.cases.length <= 1);
    if (seed !== 1) continue;
    const before = S.totals(g);
    g.phase = 3;
    Ops.opsTick(g);
    Ops.opsTick(g);
    assert.equal(Ops.opsSummary(g).credits, 450);
    assert.equal(S.totals(g).costs, before.costs - 450);
    assert.equal(S.totals(g).balance, before.balance);
    assert.equal(S.totals(g).revenue, before.revenue);
  }
});
