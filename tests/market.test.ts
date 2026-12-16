import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import * as Sales from "../src/sunset/sales.ts";
import * as Ops from "../src/sunset/ops.ts";
import * as P from "../src/sunset/peopleEvents.ts";
import { decline, refusal } from "../src/sunset/decisions.ts";
import { score } from "../src/sunset/certificateArt.ts";

function open(seed = 123) {
  const g = S.freshCareer(false, seed);
  for (const id of [0, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  return g;
}
test("A quiet day is stable after reload. A one-off campaign funds actual buyer calls, not signed contracts", () => {
  const g = open();
  g.day = 2;
  g.elapsed = 24;
  assert.equal(Sales.quiet(g), true);
  const a = S.parseCareer(JSON.stringify(g));
  assert.ok(Sales.campaignOpen(a));
  const cash = S.totals(a).balance;
  const sold = S.sold(a).length;
  assert.ok(Sales.retarget(a, true));
  assert.equal(S.totals(a).balance, cash - 900);
  assert.equal(S.sold(a).length, sold);
  assert.ok(a.sales.leads.length >= 1 && a.sales.leads.length <= 5);
  assert.equal(S.dailyReport(a, "Test").marketing, 900);
  assert.ok(!Sales.retarget(S.parseCareer(JSON.stringify(a)), true));
  const refused = structuredClone(g);
  const morale = refused.staff[12].levels[1];
  assert.ok(Sales.retarget(refused, false));
  assert.equal(refused.staff[12].levels[1], morale - 6);
  assert.equal(S.totals(refused).balance, cash);
  assert.ok(!Sales.retarget(refused, true));
  const idle = structuredClone(g);
  idle.staff[12].away = 24;
  assert.ok(!Sales.retarget(idle, true));
  g.capital = 0;
  assert.ok(!Sales.retarget(g, true));
});
test("Matched days have fewer new enquiries in a slowdown. More ads and retargeting put leads into the queue", () => {
  let slow = 0,
    normal = 0,
    paid = 0;
  for (let i = 1; i <= 60; i++) {
    const g = open(i);
    g.day = (i % 3) + 2;
    for (const [j, a] of [
      g,
      structuredClone(g),
      structuredClone(g),
    ].entries()) {
      if (j === 1) a.day = 1;
      if (j === 2) Sales.retarget(a, true);
      for (let h = 0; h < 8; h++) {
        a.elapsed = h;
        a.hour = 9 + h;
        if (j === 2) Sales.salesMarketing(a, 200);
        Sales.salesHour(a);
        if (a.call === "salesOffer") S.resolve(a, a.call, 0);
      }
      if (j === 0) slow += a.sales.generated;
      if (j === 1) normal += a.sales.generated;
      if (j === 2) paid += a.sales.generated;
    }
  }
  assert.ok(slow < normal * 0.35);
  assert.ok(paid > slow * 1.8);
});
test("Declining a worker suggestion lowers their morale and colleagues' morale only once", () => {
  const g = open();
  S.nextTopic(g);
  const id = S.speaker(g)!.id;
  const before = g.staff.map((p) => p.levels[1]);
  assert.ok(refusal(g));
  assert.equal(decline(g), true);
  assert.equal(decline(g), false);
  for (const p of S.team(g))
    assert.equal(p.levels[1], before[p.id] - (id === p.id ? 6 : 2));
  const restored = S.parseCareer(JSON.stringify(g));
  assert.ok(!decline(restored));
  assert.equal(S.topic(restored), undefined);
});
test("Declining an earned raise closes the request without promising a review", () => {
  for (let seed = 1; seed < 120; seed++) {
    const g = open(seed);
    for (let i = 1; i <= 3; i++) P.salesWin(g, 0, 6500, i);
    g.hour = g.peopleState.windows[0];
    g.elapsed = g.hour - 9;
    P.peopleTick(g, true);
    if (g.peopleState.current?.kind !== "raise") continue;
    const worker = g.staff[g.peopleState.current.worker],
      pay = worker.pay;
    assert.ok(decline(g));
    assert.equal(worker.pay, pay);
    assert.equal(g.peopleState.current, null);
    assert.equal(S.parseCareer(JSON.stringify(g)).call, "");
    return;
  }
  assert.fail("No pay requests");
});
test("Rejecting a deposit demand defers principal while paying a fee and preserving liabilities", () => {
  const g = open();
  g.hour = 14;
  g.elapsed = 5;
  Ops.opsTick(g);
  Ops.openOps(g);
  const t = S.totals(g);
  assert.equal(g.call, "ops");
  assert.equal(refusal(g)?.index, 1);
  assert.ok(decline(g));
  assert.equal(S.totals(g).balance, t.balance - 375);
  assert.equal(g.booked.length, 6);
  assert.ok(
    g.ledger.filter((r) => r.key.startsWith("bid")).every((r) => r.paid === 0),
  );
  assert.ok(!decline(g));
});
test("CEO certificate score awards margin, exhibitors, team and turnout separately", () => {
  const r = {
    name: "Alex",
    show: "Test",
    season: "Spring 2027",
    profit: 2500,
    revenue: 10000,
    sold: 1,
    visits: 100,
    registrations: 100,
    team: 100,
    exhibitors: 100,
  };
  assert.equal(score(r), 100);
  assert.equal(score({ ...r, profit: -1 }), 60);
  assert.equal(
    score({ ...r, profit: 0, exhibitors: 0, team: 0, registrations: 0 }),
    0,
  );
});
