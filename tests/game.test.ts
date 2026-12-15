import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  sign,
  weekly,
  settle,
  encode,
  decode,
  hire,
  revenue,
  sold,
} from "../src/engine/game.ts";
test("season is deterministic through a save and reload", () => {
  const g = initial();
  sign(g);
  assert.equal(g.cash, 500000 - hire(g) / 4);
  for (let i = 0; i < 26; i++) weekly(g);
  const copy = decode(encode(g));
  for (const a of [g, copy]) {
    while (a.week) weekly(a);
    assert.ok(sold(a) <= 2400);
    assert.equal(a.paidHire, hire(a));
    assert.ok(Math.abs(a.received - revenue(a)) < 0.01);
    settle(a);
    assert.ok(Math.abs(a.cash - a.opening - a.received + a.cost) < 0.01);
  }
  assert.deepEqual(copy, g);
  assert.throws(() => decode("{}"));
});
