import { briefing, rule } from "../src/engine/director.ts";
import { frameClock } from "../src/engine/office.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { can, saveSlots } from "../src/data/entitlements.ts";
import { initial, decode, encode, sign } from "../src/engine/game.ts";
import { week } from "../src/engine/planning.ts";
import { venues } from "../src/data/venues.ts";
test("zero-key review has free speeds, no upgrade and one manual slot", () => {
  assert.ok(can("fast") && can("skip"));
  assert.ok(!can("customStaff") && !can("furtherEditions"));
  assert.deepEqual(saveSlots(5), [1]);
  assert.equal(venues.filter((v) => v.tier === "Starter").length, 3);
});
test("legacy saves keep the original venue after the starter additions", () => {
  const g = initial();
  g.version = 1;
  g.venue = 1;
  const migrated = decode(encode(g));
  assert.equal(migrated.version, 2);
  assert.equal(venues[migrated.venue].city, "Liverpool");
});
test("planning can reach results with free controls", () => {
  const g = initial();
  sign(g);
  for (let i = 0; i < 55 && g.week; i++) {
    if (briefing(g)) rule(g, 0);
    week(g, true);
  }
  assert.equal(g.phase, "results");
});

test("director decisions block skips, persist, branch and apply once", () => {
  const g = initial();
  sign(g);
  const cash = g.cash;
  week(g, true);
  assert.equal(g.week, 52);
  assert.ok(briefing(g));
  assert.ok(rule(g, 0));
  assert.equal(g.cash, cash - 3500);
  assert.equal(g.team[0].energy, 74);
  assert.ok(!rule(g, 1));
  week(g, true);
  assert.equal(g.week, 51);
  assert.equal(briefing(decode(encode(g)))?.title, "A promise from Sales");
  const b = initial();
  sign(b);
  rule(b, 1);
  week(b, true);
  assert.equal(briefing(b)?.title, "The preview is full");
  rule(b, 1);
  week(b, true);
  assert.equal(b.week, 48);
  assert.ok(briefing(b));
});
test("motion never reverses at second boundaries, speed changes or pauses", () => {
  let clock = 0,
    frame = 0;
  for (const speed of [1, 4, 0, 1, 4, 4, 1]) {
    for (let i = 0; i < 60; i++) {
      const next = frameClock(frame, clock, speed, 1 / 60);
      assert.ok(next >= frame);
      assert.ok(next - frame < 0.09);
      if (!speed) assert.equal(next, frame);
      frame = next;
    }
    clock += speed;
  }
  assert.ok(Math.abs(frame - clock) < 0.1);
});
