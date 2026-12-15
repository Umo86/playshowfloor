import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  sign,
  decode,
  encode,
  weekly,
  sold,
  revenue,
} from "../src/engine/game.ts";
import {
  at,
  draft,
  publish,
  check,
  fee,
  listed,
} from "../src/engine/layout.ts";
import { install, income, liveSales } from "../src/engine/tycoon.ts";
import { beginSite } from "../src/engine/show.ts";
function setup() {
  const g = initial();
  sign(g);
  return g;
}
function plot(number: number, x: number, z: number, w = 3, d = 4, rate = 320) {
  return at(
    {
      id: -1000 - number,
      k: 0,
      r: 0,
      x: 0,
      z: 0,
      plot: { number, w, d, rate },
    },
    x,
    z,
  );
}
test("Inventory commits atomically, protects access and prevents package overlaps", () => {
  const g = setup(),
    cash = g.cash,
    base = draft(g);
  const one = plot(1, 4, 4, 6, 5);
  assert.match(check(g, [...base, one, plot(2, 8, 4)]), /occupied/);
  assert.equal(publish(g, [...base, plot(1, 14, 4)]), false);
  assert.equal(publish(g, [...base, plot(1, 4, 4, 4, 5, 0)]), false);
  assert.equal(g.cash, cash);
  assert.ok(publish(g, [...base, one, plot(2, 10, 4)]));
  assert.equal(g.cash, cash - 1040);
  assert.equal(install(g, 3, 2, 1), false);
  assert.equal(fee(g, draft(g)), 0);
});
test("Mixed prices follow plots through live sales, reload and skipped weeks with no extra stands", () => {
  let g = setup();
  assert.ok(
    publish(g, [
      ...draft(g),
      plot(1, 4, 4, 6, 5, 425),
      plot(2, 10, 4, 2, 2, 297.5),
    ]),
  );
  g.clock = 6;
  liveSales(g);
  assert.equal(revenue(g), 12750);
  g = decode(encode(g));
  const locked = g.items.find((i) => i.id === 0)!;
  assert.equal(locked.plot?.number, 1);
  assert.equal(
    publish(
      g,
      draft(g).filter((i) => i.id !== 0),
    ),
    false,
  );
  income(g);
  weekly(g);
  income(g);
  weekly(g);
  assert.equal(sold(g), 34);
  assert.equal(revenue(g), 13940);
  assert.equal(g.stands.length, 2);
  assert.equal(g.items.filter(listed).length, 0);
  for (let i = 0; i < 8; i++) {
    income(g);
    weekly(g);
  }
  assert.equal(g.stands.length, 2);
  assert.equal(g.floorIncome, 1900);
});
test("Sales respects leave and unbooked plots never reach build-up", () => {
  const g = setup();
  g.team.forEach((s) => (s.off = true));
  assert.ok(publish(g, [...draft(g), plot(1, 4, 4)]));
  income(g);
  assert.equal(g.stands.length, 0);
  beginSite(g);
  assert.equal(g.items.filter(listed).length, 0);
});
test("Moving and resizing a listing leaves its fee paid, and capacity is enforced", () => {
  const g = setup();
  assert.ok(publish(g, [...draft(g), plot(1, 4, 4)]));
  const cash = g.cash;
  assert.ok(
    publish(
      g,
      g.items.map((a) => (listed(a) ? plot(1, 20, 4, 8, 4, 405) : a)),
    ),
  );
  assert.equal(g.cash, cash);
  g.gross = 50;
  assert.match(check(g, g.items), /leased area/);
});
