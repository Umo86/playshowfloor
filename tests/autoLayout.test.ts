import assert from "node:assert/strict";
import test from "node:test";
import { initial, sign, type Item } from "../src/engine/game.ts";
import {
  at,
  check,
  draft,
  fee,
  fillSpace,
  listed,
  overlaps,
  publish,
  remaining,
  standCost,
} from "../src/engine/layout.ts";
import { width } from "../src/engine/plan.ts";

function planning() {
  const g = initial();
  sign(g);
  return g;
}

test("One batch fills the lease, uses the chosen rate and charges once on publication", () => {
  const g = planning();
  const items = draft(g);
  const before = structuredClone({ g, items });
  const batch = fillSpace(g, items, 339.75);
  const next = [...items, ...batch];
  const count = Math.floor(remaining(g, items) / 16);
  assert.equal(batch.length, count);
  assert.ok(
    batch.every(
      (a) =>
        listed(a) && a.plot.w === 4 && a.plot.d === 4 && a.plot.rate === 339.75,
    ),
  );
  assert.equal(fee(g, next), count * standCost);
  assert.equal(check(g, next), "");
  assert.deepEqual(fillSpace(g, next, 300), []);
  assert.deepEqual({ g, items }, before);
  assert.ok(publish(g, next));
  assert.equal(g.cash, before.g.cash - count * standCost);
  assert.equal(g.floorCost, count * standCost);
  assert.equal(g.nextPlot, 1 + count);
  assert.ok(publish(g, draft(g)));
  assert.equal(g.floorCost, count * standCost);
});

test("Existing bookings, custom stands and unpaid draft costs constrain the batch", () => {
  const g = planning();
  g.stands.push({ id: 0, size: 18, value: 7000, shell: true, paid: true });
  const items = draft(g);
  const custom = at(
    {
      id: -1042,
      x: 0,
      z: 0,
      k: 0,
      r: 0,
      plot: { number: 42, w: 5, d: 7, rate: 410 },
    },
    5,
    7,
  );
  items.push(custom);
  g.cash = standCost * 5 - 1;
  const batch = fillSpace(g, items, 300);
  assert.equal(batch.length, 3);
  assert.equal(batch[0].plot.number, 43);
  assert.equal(fee(g, [...items, ...batch]), 4 * standCost);
  assert.equal(check(g, [...items, ...batch]), "");
  assert.ok(batch.every((a) => items.every((b) => !overlaps(a, b))));
  assert.deepEqual(fillSpace(g, [...items, ...batch], 300), []);
  g.cash = standCost - 1;
  assert.deepEqual(fillSpace(g, draft(g), 300), []);
});

test("A full hall or invalid asking price never produces an unpublishable batch", () => {
  const g = planning();
  const items: Item[] = [];
  const n = width(g);
  for (let z = 1; z < n - 1; z++)
    for (let x = 1; x < n - 1; x++) {
      if (x % 4 && z % 4)
        items.push({ id: -items.length - 1, x, z, k: 3, r: 0 });
    }
  assert.deepEqual(fillSpace(g, items, 300), []);
  items.pop();
  assert.equal(fillSpace(g, items, 300).length, 1);
  for (const rate of [0, -2, 1.234, Infinity])
    assert.deepEqual(fillSpace(g, items, rate), []);
  g.phase = "build";
  assert.deepEqual(fillSpace(g, items, 300), []);
});
