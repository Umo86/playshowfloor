import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import * as Ops from "../src/sunset/ops.ts";
import { openIncident } from "../src/sunset/incidents.ts";
import { vendorCases, vendorFollowup } from "../src/sunset/vendorCases.ts";

function signed(tier = 1) {
  const g = S.freshCareer(false, 123);
  for (const id of [0, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  assert.ok(S.contract(g, Array(6).fill(tier)));
  g.phase = 1;
  g.day = 1;
  g.elapsed = g.planning * 24 + 4;
  g.hour = 13;
  return g;
}

test("A late exhibitor artwork change only bills affected panels and one courier", () => {
  const g = signed();
  const c = vendorCases.artwork;
  assert.equal(c.question(g), undefined);
  g.ops.orders[1].checked = true;
  const before = structuredClone(g);
  assert.equal(c.question(g)?.[3][0][1], 3 * 45 + 280);
  assert.deepEqual(g, before);
  const digital = structuredClone(g);
  const money = S.totals(g).balance;
  c.resolve(g, 0);
  assert.equal(money - S.totals(g).balance, 415);
  assert.equal(Ops.opsSummary(g).extras, 415);
  assert.equal(g.ledger.filter((r) => r.key === "late-artwork").length, 1);
  c.resolve(digital, 1);
  assert.equal(S.totals(digital).balance, money);
  assert.equal(digital.quality, g.quality - 2);
  const smaller = structuredClone(before);
  S.sold(smaller)[0].w = 4;
  assert.equal(c.question(smaller)?.[3][0][1], 2 * 45 + 280);
  for (const s of S.sold(smaller)) s.kind = 1;
  assert.equal(c.question(smaller), undefined);
});

test("A supplier-wide rush reprint precludes another artwork charge", () => {
  let exercised = false;
  for (let seed = 1; seed <= 80 && !exercised; seed++) {
    const g = signed(0);
    g.ops.seed = seed;
    Ops.checkDelivery(g, g.ops.orders[1]);
    if (!g.ops.cases.some((c) => c.kind === "signs")) continue;
    assert.equal(vendorCases.artwork.question(g), undefined);
    exercised = true;
  }
  assert.ok(exercised);
});

test("Venue rigging depends on the booked geometry, with a cheaper redesign or a night crew", () => {
  const g = signed();
  const c = vendorCases.rigging;
  const before = S.totals(g).balance;
  const quality = g.quality;
  for (const choice of [0, 1]) {
    const branch = structuredClone(g);
    c.resolve(branch, choice);
    const fee = choice === 0 ? 350 : 1800;
    assert.equal(before - S.totals(branch).balance, fee);
    assert.equal(Ops.opsSummary(branch).extras, fee);
    assert.equal(branch.quality, quality - (choice === 0 ? 1 : 0));
  }
  for (const s of S.sold(g)) s.w = 3;
  assert.equal(c.question(g), undefined);
});

function billed() {
  const g = signed();
  g.day = 2;
  g.elapsed += 24;
  g.ops.orders[2].checked = true;
  return g;
}
test("Matching the security purchase order consumes Ops time and avoids a duplicate without booking a saving", () => {
  const g = billed();
  const initial = S.totals(g).balance;
  const lead = Ops.opsPerformance(g).owner;
  assert.ok(lead >= 0);
  assert.ok(vendorCases.duplicate.question(g));
  vendorCases.duplicate.resolve(g, 0);
  assert.equal(g.peopleState.roster[lead].busy, 1);
  assert.equal(S.totals(g).balance, initial);
  assert.equal(Ops.opsSummary(g).credits, 0);
  assert.equal(Ops.opsSummary(g).extras, 0);
});

test("A delayed credit on a verified duplicate survives reload, pays only once and is not revenue", () => {
  const original = billed();
  const initial = S.totals(original);
  vendorCases.duplicate.resolve(original, 1);
  const g = S.parseCareer(JSON.stringify(original));
  assert.equal(vendorCases.duplicate.question(g), undefined);
  const due = g.incidents.duplicateDue;
  assert.equal(due, g.elapsed + 20);
  g.elapsed = due - 1;
  vendorFollowup(g);
  assert.equal(S.totals(g).balance, initial.balance - 900);
  g.day = 3;
  g.hour = 9;
  g.elapsed++;
  vendorFollowup(g);
  vendorFollowup(g);
  assert.equal(S.totals(g).balance, initial.balance);
  assert.equal(S.totals(g).revenue, initial.revenue);
  assert.equal(S.totals(g).costs, initial.costs);
  assert.equal(Ops.opsSummary(g).variance, 0);
  assert.equal(Ops.opsSummary(g).credits, 900);
  assert.deepEqual(
    g.movements
      .filter((m) => m.key === "security-repeat-shift")
      .map((m) => m.amount),
    [-900, 900],
  );
});
test("Missing delivery evidence or nobody to submit the claim loses the £900 credit", () => {
  for (const noCover of [true, false]) {
    const g = billed();
    const initial = S.totals(g).balance;
    vendorCases.duplicate.resolve(g, 1);
    if (noCover) g.staff[6].away = 24;
    else g.ops.orders[2].checked = false;
    g.elapsed = g.incidents.duplicateDue;
    g.day = 3;
    g.hour = 9;
    vendorFollowup(g);
    g.staff[6].away = 0;
    g.ops.orders[2].checked = true;
    vendorFollowup(g);
    assert.equal(S.totals(g).balance, initial - 900);
    assert.equal(Ops.opsSummary(g).variance, 900);
    assert.equal(Ops.opsSummary(g).credits, 0);
  }
});

test("A spare scanner reduces the queue loss, while immediate hire preserves arrivals for £750", () => {
  const losses = [];
  for (const tier of [0, 1]) {
    const g = signed(tier);
    g.phase = 2;
    g.ticket = 15;
    g.quality = 70;
    g.registrations = 3200;
    const instant = structuredClone(g);
    const amount = S.totals(g).balance;
    const q = vendorCases.equipment.question(g)!;
    assert.match(q[3][0][0], tier === 0 ? /45 minutes/ : /15 minutes/);
    vendorCases.equipment.resolve(g, 0);
    vendorCases.equipment.resolve(instant, 1);
    const loss = g.incidents.queueLoss;
    assert.ok(loss > 0);
    losses.push(loss);
    assert.equal(instant.incidents.queueLoss, 0);
    assert.equal(S.totals(g).balance, amount);
    assert.equal(S.totals(instant).balance, amount - 750);
    assert.equal(Ops.opsSummary(instant).extras, 750);
    assert.equal(S.totals(instant).tickets - S.totals(g).tickets, 15 * loss);
    // Identical demand, clock and staff. Only the first intake differs.
    S.advance(g, 0, true, 1);
    S.advance(instant, 0, true, 1);
    assert.equal(instant.visitors - g.visitors, loss);
    assert.equal(g.incidents.queueLoss, 0);
  }
  assert.ok(losses[0] > losses[1]);
});

test("Each vendor decision can be previewed, saved and resolved exactly once", () => {
  for (const key of ["artwork", "rigging", "duplicate", "equipment"] as const) {
    const g = key === "duplicate" ? billed() : signed();
    if (key === "equipment") g.phase = 2;
    g.ops.orders[1].checked = true;
    assert.ok(openIncident(g, key));
    const saved = JSON.stringify(g);
    for (const choice of [0, 1]) {
      const effect = S.impact(g, choice);
      assert.equal(JSON.stringify(g), saved);
      const restored = S.parseCareer(saved);
      const before = S.totals(restored);
      assert.ok(S.resolve(restored, "incident", choice));
      const after = S.totals(restored);
      assert.equal(
        effect.cash,
        Math.round((after.balance - before.balance) * 100) / 100,
      );
      assert.equal(effect.profit, Math.round(after.forecast - before.forecast));
      assert.equal(restored.incidents.history[0].key, key);
      assert.ok(!S.resolve(restored, "incident", choice));
      assert.ok(!openIncident(S.parseCareer(JSON.stringify(restored)), key));
    }
  }
});
