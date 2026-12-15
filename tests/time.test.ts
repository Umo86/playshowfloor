import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  sign,
  encode,
  decode,
  candidate,
} from "../src/engine/game.ts";
import { elapse, skip, catchUp } from "../src/engine/time.ts";
import { sell } from "../src/engine/deals.ts";
test("free has seven real hours per week, no skips, twelve minutes per live period", () => {
  const g = initial();
  sign(g);
  skip(g, "free", "decision");
  skip(g, "free", "day");
  assert.equal(g.week, 52);
  assert.equal(g.elapsed, 0);
  elapse(g, 25199);
  assert.equal(g.week, 52);
  elapse(g, 1);
  assert.equal(g.week, 51);
  g.phase = "open";
  elapse(g, 719);
  assert.equal(g.period, 0);
  elapse(g, 1);
  assert.equal(g.period, 1);
  assert.ok(g.incidents.length);
  elapse(g, 3600);
  assert.equal(g.period, 1);
});
test("offline time stops for a choice and respects pause", () => {
  const g = initial();
  sign(g);
  g.stamp = 1000;
  g.running = false;
  catchUp(g, 3601000);
  assert.equal(g.elapsed, 0);
  g.running = true;
  catchUp(g, 1000000000);
  assert.ok(g.card >= 0);
  assert.ok(g.week > 0);
  const before = g.week;
  catchUp(g, 2000000000);
  assert.equal(g.week, before);
});
test("pro day skip and one contract per week", () => {
  const g = initial();
  sign(g);
  skip(g, "pro", "day");
  assert.equal(g.elapsed, 3600);
  g.regs = 8000;
  assert.equal(sell(g, 0, "free"), false);
  assert.equal(sell(g, 0, "pro"), true);
  assert.equal(sell(g, 1, "pro"), false);
  skip(g, "pro", "week");
  g.regs = 8000;
  assert.ok(sell(g, 1, "pro"));
  assert.equal(sell(g, 0, "pro"), false);
});
test("custom characters retain their appearance and traits", () => {
  const g = initial(),
    s = candidate(100, 2, 84);
  s.customName = "Chris";
  s.look = [...g.avatar];
  s.traits = [3, 7];
  g.team.push(s);
  assert.deepEqual(decode(encode(g)).team.at(-1), s);
});
