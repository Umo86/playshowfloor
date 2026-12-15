import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  sign,
  decode,
  encode,
  sold,
  hire,
  weekly,
} from "../src/engine/game.ts";
import { arrange, width, issues } from "../src/engine/plan.ts";
import {
  autoSite,
  install,
  level,
  expand,
  expansion,
  income,
  liveSales,
} from "../src/engine/tycoon.ts";
import { route, workPlan, prioritize } from "../src/engine/floor.ts";
function booked() {
  const g = initial();
  sign(g);
  return g;
}
test("Packages respect aisles, cash, maximum level and saves", () => {
  const g = booked(),
    start = g.cash;
  assert.equal(install(g, 10, 4, 5), false);
  assert.equal(install(g, 10, 1, 1), true);
  assert.equal(install(g, 3, 1, 1), false);
  assert.ok(install(g, 10) && install(g, 10));
  assert.equal(install(g, 10), false);
  assert.equal(g.cash, start - 3200 * 6);
  assert.equal(level(decode(encode(g)), 10), 3);
  g.cash = 1;
  assert.equal(autoSite(g, 2), false);
});
test("Plot handoff pays the fit-out once and does not duplicate a sale on reload", () => {
  let g = booked();
  assert.ok(install(g, 0, 2, 2));
  const cash = g.cash;
  g.clock = 6;
  liveSales(g);
  assert.equal(g.cash, cash + 950 + g.stands[0].value * 0.25);
  assert.equal(g.items.find((a) => a.id === g.stands[0].id)?.x, 2);
  g = decode(encode(g));
  liveSales(g);
  assert.equal(g.stands.length, 1);
  assert.ok(autoSite(g, 10));
  g.clock = 16;
  liveSales(g);
  assert.equal(g.stands.length, 2);
  income(g);
  assert.equal(g.stands.length, 2);
  assert.equal(issues(arrange(g), width(g)).size, 0);
});
test("Unavailable sales staff cannot take deposits or exceed capacity", () => {
  const g = booked();
  g.clock = 30;
  g.team.forEach((s) => (s.off = true));
  liveSales(g);
  assert.equal(sold(g), 0);
  g.team.forEach((s) => (s.off = false));
  g.gross = 10;
  liveSales(g);
  assert.equal(sold(g), 0);
});
test("Expansion adds tiles and reconciles deposits at each hire instalment", () => {
  for (const week of [52, 26, 25, 6, 5]) {
    const g = booked();
    g.week = week;
    const ratio = week >= 26 ? 0.25 : week >= 6 ? 0.5 : 1;
    g.paidHire = hire(g) * ratio;
    const before = g.cash,
      rate = expansion(g),
      n = width(g);
    assert.ok(expand(g));
    assert.equal(g.cash, before - rate.deposit);
    assert.equal(g.paidHire, hire(g) * ratio);
    assert.ok(width(g) > n);
    while (g.week > 0 && g.phase === "plan") weekly(g);
    assert.equal(g.paidHire, hire(g));
  }
});
test("Every booked stand is built and removed once and priorities only affect waiting jobs", () => {
  const g = booked();
  for (let i = 0; i < 40; i++) {
    g.leads = 0;
    g.clock = 8;
    liveSales(g);
  }
  const items = arrange(g);
  g.phase = "build";
  const built = [1, 2, 3].flatMap((day) => {
    g.day = day;
    const plan = workPlan(g, items);
    assert.equal(prioritize(plan, plan.jobs[0].id, 0), false);
    const last = plan.jobs.at(-1)!;
    assert.ok(prioritize(plan, last.id, 0));
    assert.equal(plan.jobs[plan.crews], last);
    return plan.jobs;
  });
  g.phase = "close";
  const removed = [1, 3].flatMap((p) => {
    g.period = p;
    return workPlan(g, items).jobs;
  });
  assert.equal(built.length, 40);
  assert.equal(new Set(built).size, 40);
  assert.equal(removed.length, 40);
  assert.deepEqual(new Set(built), new Set(removed));
});
test("Visitors move and stop along circulation aisles", () => {
  for (let i = 0; i < 80; i++) {
    let resting = false,
      moving = false;
    for (let t = 0; t < 120; t += 0.5) {
      const { x, z, walk } = route(i, 21, t);
      const distance = (v: number) => Math.abs(v - Math.round(v / 4) * 4);
      assert.ok(Math.min(distance(x), distance(z)) <= 0.18);
      resting ||= !walk;
      moving ||= walk;
    }
    assert.ok(resting && moving);
  }
});
