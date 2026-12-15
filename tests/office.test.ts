import test from "node:test";
import assert from "node:assert/strict";
import { initial, sign, weekly } from "../src/engine/game.ts";
import { path, tick } from "../src/engine/office.ts";
test("skip and realtime frame lengths give the same week", () => {
  const a = initial();
  sign(a);
  const b = structuredClone(a);
  tick(a, 13);
  tick(a, 17);
  weekly(a);
  weekly(b);
  assert.deepEqual(a, b);
});
test("walk round desks on the route to the kettle", () => {
  const p = path([-2.5, 2.5], [4, -2.5], []);
  assert.ok(p.length > 12);
  assert.deepEqual(p.at(-1), [4, -2.5]);
  assert.ok(!p.some(([x, z]) => x < 1.4 && x > -4 && Math.abs(z - 1.31) < 0.7));
});
test("credit limit counts consecutive weeks and exempts sandbox", () => {
  for (const mode of [0, 2]) {
    const g = initial();
    g.mode = mode;
    sign(g);
    g.cash = -200000;
    for (let i = 0; i < 4; i++) weekly(g);
    assert.equal(g.phase, mode ? "plan" : "lost");
  }
});
