import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import { opsSummary } from "../src/sunset/ops.ts";
import { venueCases, venueFollowup } from "../src/sunset/venueCases.ts";

function setup() {
  const g = S.freshCareer(false, 123);
  for (const id of [0, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  assert.ok(S.contract(g, [1, 1, 1, 1, 1, 1]));
  g.who = 6;
  return g;
}

test("Catering requires a real booking and reconciles one estimate with opening check-ins", () => {
  const g = setup();
  g.phase = 1;
  assert.equal(venueCases.catering.question(g), undefined);
  g.phase = 0;
  S.nextTopic(g);
  assert.equal(g.call, "breakfast");
  assert.ok(S.resolve(g, "breakfast", 0));
  g.phase = 1;
  g.day = 2;
  const before = JSON.stringify(g);
  const offer = venueCases.catering.question(g)!;
  assert.match(offer[2], /100 places/);
  assert.equal(JSON.stringify(g), before);
  const t = S.totals(g);
  venueCases.catering.resolve(g, 1);
  assert.equal(S.totals(g).balance, t.balance);
  assert.ok(S.totals(g).forecast < t.forecast);
  const saved = S.parseCareer(JSON.stringify(g));
  saved.phase = 2;
  saved.day = 1;
  saved.hour = 12;
  saved.visitors = 600;
  venueFollowup(saved);
  assert.equal(S.totals(saved).balance, t.balance);
  saved.hour = 13;
  venueFollowup(saved);
  const expected = (100 - S.sold(saved).length - 30) * 18;
  assert.equal(S.totals(saved).balance, t.balance - expected);
  assert.equal(S.totals(saved).costs, t.costs + expected);
  assert.equal(opsSummary(saved).extras, expected);
  assert.equal(saved.incidents.catering, null);
  const paid = S.parseCareer(JSON.stringify(saved));
  venueFollowup(paid);
  assert.deepEqual(
    paid.movements
      .filter((r) => r.key === "venue-catering")
      .map((r) => r.amount),
    [-expected],
  );
});

test("Negotiating down lowers meal exposure but a larger actual crowd can exceed the reduced guarantee", () => {
  const g = setup();
  assert.ok(S.buy(g, 1, false));
  g.phase = 1;
  const held = structuredClone(g);
  venueCases.catering.resolve(held, 1);
  venueCases.catering.resolve(g, 0);
  assert.ok(
    g.incidents.catering!.guarantee < held.incidents.catering!.guarantee,
  );
  assert.ok(S.totals(g).forecast > S.totals(held).forecast);
  const quality = g.quality,
    before = S.totals(g).balance;
  g.phase = 2;
  g.hour = 13;
  g.visitors = 3000;
  venueFollowup(g);
  assert.equal(S.totals(g).balance, before);
  assert.ok(g.quality < quality);
  assert.equal(opsSummary(g).extras, 0);
});

test("Only an underbooked room needs a move or a single £2,600 room invoice", () => {
  const g = setup();
  g.plan = g.plan.filter((s) => s.kind !== 5);
  assert.equal(venueCases.breakout.question(g), undefined);
  assert.ok(S.buy(g, 3, false));
  g.registrations = 20000;
  assert.equal(venueCases.breakout.question(g), undefined);
  g.registrations = 2000;
  assert.ok(venueCases.breakout.question(g));
  const t = S.totals(g);
  const moved = structuredClone(g);
  venueCases.breakout.resolve(moved, 0);
  assert.equal(S.totals(moved).balance, t.balance - 400);
  assert.equal(opsSummary(moved).extras, 400);
  venueCases.breakout.resolve(g, 1);
  assert.equal(S.totals(g).balance, t.balance);
  assert.equal(S.totals(g).forecast, t.forecast - 2600);
  g.phase = 3;
  S.closeDay(g);
  assert.deepEqual(
    g.movements.filter((m) => m.key === "venue-breakout").map((m) => m.amount),
    [-2600],
  );
});

test("Handback uses actual occupied floor and crew, rounds up started hours, and honours overtime cover", () => {
  const g = setup();
  g.phase = 3;
  g.hour = 13;
  assert.equal(venueCases.handback.question(g), undefined);
  g.staff[6].away = 24;
  assert.match(venueCases.handback.question(g)![3][1][0], /£1,200/);
  for (const s of S.available(g).slice(0, 16)) S.book(g, s);
  const offer = venueCases.handback.question(g)!;
  const minutes = Number(offer[2].match(/(\d+) minutes/)![1]);
  assert.ok(minutes > 60 && minutes % 60 !== 0);
  const cost = Math.ceil(minutes / 60) * 1200;
  const extra = structuredClone(g);
  venueCases.handback.resolve(extra, 0);
  assert.equal(S.totals(extra).balance, S.totals(g).balance - 650);
  assert.equal(opsSummary(extra).extras, 650);
  const covered = structuredClone(g);
  covered.booked[0] = 2;
  assert.equal(venueCases.handback.question(covered), undefined);
  const t = S.totals(g);
  venueCases.handback.resolve(g, 1);
  assert.equal(S.totals(g).balance, t.balance);
  assert.equal(S.totals(g).forecast, t.forecast - cost);
  S.closeDay(g);
  assert.deepEqual(
    g.movements.filter((m) => m.key === "venue-handback").map((m) => m.amount),
    [-cost],
  );
});
