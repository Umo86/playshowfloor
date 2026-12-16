import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import { salesMarketing, salesForecast } from "../src/sunset/sales.ts";
import { opsSummary } from "../src/sunset/ops.ts";
import {
  commercialCases,
  adEfficiency,
  commercialFollowup,
} from "../src/sunset/commercialCases.ts";

function edition() {
  const g = S.freshCareer(true, 1);
  // With three reps, demand limits the final day forecast.
  for (const id of [0, 1, 2, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  return g;
}

const { sponsorExit, targeting } = commercialCases;
test("Cancellation can only remove the unpaid amount on a confirmed, live branded slot", () => {
  const g = edition();
  assert.ok(!sponsorExit.question(g));
  assert.ok(S.buy(g, 5, true));
  const deal = g.ledger.find((r) => r.key === "deal5")!;
  assert.deepEqual([deal.value, deal.paid], [16000, 4800]);
  assert.ok(!sponsorExit.question(g));
  g.phase = 1;
  const saved = JSON.stringify(g);
  const q = sponsorExit.question(g)!;
  assert.match(q[2], /£11,200/);
  assert.match(q[2], /£4,800/);
  assert.equal(JSON.stringify(g), saved);
  const previous = S.totals(g);
  sponsorExit.resolve(g, 1);
  assert.deepEqual([deal.value, deal.paid], [4800, 4800]);
  assert.equal(S.totals(g).balance, previous.balance - 1100);
  assert.equal(
    Math.round((S.totals(g).forecast - previous.forecast) * 100),
    -1230000,
  );
  assert.equal(opsSummary(g).extras, 1100);
  const after = JSON.stringify(g);
  sponsorExit.resolve(g, 0);
  assert.equal(JSON.stringify(g), after);
  const older = JSON.parse(saved);
  older.ledger.find((r: S.Receipt) => r.key === "deal5").paid = 16000;
  assert.ok(!sponsorExit.question(older));
});

test("A replacement is a separate receivable paid once at final close", () => {
  const g = edition();
  assert.ok(S.buy(g, 6, true));
  assert.ok(S.buy(g, 7, true));
  g.phase = 1;
  const opening = S.totals(g);
  sponsorExit.resolve(g, 0);
  const substitute = g.ledger.find((r) => r.key === "replacement-deal6")!;
  assert.ok(substitute.value > 0 && substitute.value < 24500);
  assert.equal(substitute.paid, 0);
  assert.equal(S.totals(g).balance, opening.balance - 1100);
  assert.ok(!sponsorExit.question(g));
  g.phase = 3;
  g.day = 1;
  S.closeDay(g);
  assert.equal(substitute.paid, substitute.value);
  assert.deepEqual(
    g.movements.filter((m) => m.key === "deal6").map((m) => m.amount),
    [10500],
  );
  assert.deepEqual(
    g.movements.filter((m) => m.key === substitute.key).map((m) => m.amount),
    [substitute.value],
  );
  assert.equal(
    S.totals(g).balance,
    Math.round((g.capital + S.totals(g).profit) * 100) / 100,
  );
});

function adDay() {
  const g = edition();
  g.day = 2;
  g.elapsed = 24;
  S.post(g, "ads0", "Prior campaign", -100);
  return g;
}

test("Wrong audience affects paid acquisition before the decision. Retargeting only changes future work", () => {
  const g = adDay();
  const normal = structuredClone(g);
  normal.incidents.adStatus = 2;
  S.advance(g, 10, true);
  S.advance(normal, 10, true);
  assert.equal(adEfficiency(g), 0.25);
  assert.equal(adEfficiency(normal), 1);
  assert.equal(g.adSpent, 100);
  assert.ok(g.registrations < normal.registrations);
  assert.equal(S.totals(g).balance, S.totals(normal).balance);
  assert.match(targeting.question(g)![2], /£100/);
  const before = S.totals(g);
  const signups = g.registrations;
  const ledger = structuredClone(g.ledger);
  const paused = structuredClone(g);
  targeting.resolve(g, 0);
  assert.equal(g.adBudget, 800);
  assert.equal(adEfficiency(g), 1);
  assert.deepEqual(g.ledger, ledger);
  assert.equal(g.registrations, signups);
  assert.equal(S.totals(g).balance, before.balance);
  targeting.resolve(paused, 1);
  assert.equal(paused.adBudget, 0);
  assert.equal(paused.adSpent, 100);
  assert.deepEqual(paused.ledger, ledger);
  assert.equal(S.totals(paused).advertising, 0);
  assert.ok(!targeting.question(paused));
  assert.ok(!targeting.question(g));
  S.advance(paused, 38, true);
  assert.equal(paused.adSpent, 100);
});

test("The audience alert needs a real paid campaign, with reduced buyer conversion and forecast", () => {
  const g = adDay();
  g.adBudget = 0;
  g.seconds = 37.5;
  commercialFollowup(g);
  assert.equal(adEfficiency(g), 1);
  assert.ok(!targeting.question(g));
  g.adBudget = 800;
  g.day = 5;
  g.elapsed = 96;
  const normal = structuredClone(g);
  g.incidents.adStatus = 1;
  assert.ok(salesForecast(g) < salesForecast(normal));
  let healthy = 0,
    poor = 0;
  for (let i = 0; i < 200; i++) {
    const a = structuredClone(g),
      b = structuredClone(normal);
    a.sales.demand = b.sales.demand = i;
    healthy += salesMarketing(b, 100);
    poor += salesMarketing(a, 100);
  }
  assert.ok(healthy > 0 && poor > 0 && poor < healthy * 0.5);
});
