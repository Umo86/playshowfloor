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
  assert.equal(restored.booked.length, 0);
  assert.ok(Ops.openOps(restored));
  assert.ok(Ops.resolveOps(restored, 0));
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

function deposits() {
  const g = crew();
  Ops.opsTick(g);
  g.hour = 14;
  Ops.opsTick(g);
  assert.ok(Ops.openOps(g));
  assert.equal(Ops.rejectIndex(g), 1);
  assert.equal(Ops.opsQuestion(g)[1], "Six supplier deposits");
  assert.equal(g.booked.length, 0);
  return S.parseCareer(JSON.stringify(g));
}
test("Planning requires one CEO deposit decision, quotes six negotiated prices, and allows one charged extension", () => {
  const g = deposits();
  const quoted =
    standard.reduce(
      (sum, tier, i) => sum + Math.round(Ops.opsPrice(g, i, tier) * 30),
      0,
    ) / 100;
  assert.ok(Ops.opsQuestion(g)[2].includes(S.money(quoted)));
  const before = S.totals(g);
  assert.equal(S.impact(g, 0).cash, -quoted);
  assert.equal(S.impact(g, 1).cash, -375);
  assert.equal(S.impact(g, 1).profit, -375);
  assert.deepEqual(S.totals(g), before);
  const paid = structuredClone(g);
  assert.ok(S.resolve(paid, "ops", 0));
  assert.equal(S.totals(paid).forecast, before.forecast);
  assert.equal(paid.booked.length, 6);
  assert.ok(!S.resolve(paid, "ops", 0));
  assert.equal(Ops.rejectIndex(paid), -1);
  const lean = structuredClone(g);
  assert.ok(S.resolve(lean, "ops", 2));
  assert.equal(lean.quality, g.quality - 6);
  assert.ok(S.totals(lean).costs < S.totals(paid).costs);
  assert.ok(S.resolve(g, "ops", 1));
  assert.equal(S.totals(g).balance, before.balance - 375);
  const due = S.parseCareer(JSON.stringify(g));
  due.phase = 1;
  due.hour = 9;
  Ops.opsTick(due);
  assert.equal(S.totals(due).balance, before.balance - 375);
  due.hour = 10;
  const forecast = S.totals(due).forecast;
  Ops.opsTick(due);
  assert.equal(S.totals(due).balance, before.balance - 375 - quoted);
  assert.equal(S.totals(due).forecast, forecast);
  Ops.opsTick(due);
  assert.equal(due.movements.filter((m) => m.key.startsWith("bid")).length, 6);
  assert.equal(Ops.opsSummary(due).extras, 375);
});
test("Build handover requests the labelled contractor balance. Immediate, opening day and late terms all reconcile once", () => {
  const g = deposits();
  S.resolve(g, "ops", 0);
  for (const o of g.ops.orders) o.checked = true;
  const row = g.ledger.find((r) => r.key === "bid0")!;
  row.label = "Contractor changed trading name";
  g.day = 3;
  g.hour = 13;
  g.phase = 1;
  Ops.opsTick(g);
  assert.ok(Ops.openOps(g));
  const remainder = Math.round((row.paid - row.value) * 100) / 100;
  assert.ok(Ops.opsQuestion(g)[2].includes(S.money(remainder)));
  assert.ok(Ops.opsQuestion(g)[2].includes(g.ops.orders[0].supplier));
  const start = S.totals(g);
  const penalty = Math.round(remainder * 4) / 100;
  assert.equal(S.impact(g, 0).cash, -remainder);
  assert.equal(S.impact(g, 0).profit, 0);
  assert.equal(S.impact(g, 1).cash, -250);
  assert.equal(S.impact(g, 1).profit, -250);
  assert.equal(S.impact(g, 2).cash, 0);
  for (const [n, fee] of [0, 250, penalty].entries()) {
    const a = S.parseCareer(JSON.stringify(g));
    assert.ok(S.resolve(a, "ops", n));
    assert.equal(S.resolve(a, "ops", n), false);
    assert.equal(
      S.totals(a).costs,
      Math.round((start.costs + fee) * 100) / 100,
    );
    assert.equal(a.quality, g.quality - (n === 2 ? 2 : 0));
    const due = S.parseCareer(JSON.stringify(a));
    const invoice = due.ledger.find((r) => r.key === "bid0")!;
    due.phase = 2;
    due.day = 1;
    due.hour = 10;
    Ops.opsTick(due);
    assert.equal(invoice.paid, n === 0 ? row.value : row.paid);
    due.hour = 11;
    Ops.opsTick(due);
    Ops.opsTick(due);
    assert.equal(invoice.paid, n === 2 ? row.paid : row.value);
    due.phase = 3;
    due.day = 1;
    due.hour = 9;
    S.closeDay(due);
    assert.equal(invoice.paid, row.value);
    assert.equal(due.movements.filter((m) => m.key === "bid0").length, 2);
    assert.equal(due.ledger.filter((r) => r.key === "bid0").length, 1);
    assert.equal(
      S.totals(due).balance,
      Math.round((due.capital + S.totals(due).profit) * 100) / 100,
    );
  }
});
test("Both supplier requests occur in order in a complete live edition and survive both time jumps and saves", () => {
  let g = S.freshCareer(true, 123);
  for (const id of [0, 6, 12, 18]) S.hire(g, id);
  g.step = 5;
  S.launch(g);
  const calls: string[] = [];
  for (let i = 0; i < 190 && g.phase !== 4; i++) {
    if (g.call === "film") S.showtime(g);
    else if (g.call) {
      const request =
        g.call === "ops" &&
        ["Six supplier deposits", "General contractor balance"].includes(
          Ops.opsQuestion(g)[1],
        );
      if (request) calls.push(Ops.opsQuestion(g)[1]);
      assert.ok(S.resolve(g, g.call, request ? 1 : 0));
    } else S.advance(g, 0, true, 9000);
    g = S.parseCareer(JSON.stringify(g));
  }
  assert.equal(g.phase, 4);
  assert.deepEqual(calls, [
    "Six supplier deposits",
    "General contractor balance",
  ]);
  const payments = g.movements.filter((m) => m.key === "bid0");
  assert.equal(payments.length, 2);
  assert.equal(payments[0].day, g.planning + 1);
  assert.equal(payments[0].hour, 10);
  assert.equal(payments[1].day, g.planning + 4);
  assert.equal(payments[1].hour, 11);
  assert.ok(g.ledger.every((r) => r.paid === r.value));
  assert.equal(
    S.totals(g).balance,
    Math.round((g.capital + S.totals(g).profit) * 100) / 100,
  );
});
