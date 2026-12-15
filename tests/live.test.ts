import test from "node:test";
import assert from "node:assert/strict";
import { initial, sign } from "../src/engine/game.ts";
import { advanceGame, decide, dispatch, eligible } from "../src/engine/live.ts";
import { cards } from "../src/data/cards.ts";
import { nextEdition } from "../src/engine/progression.ts";
test("all cards have choices and valid conditions", () => {
  assert.ok(cards.length >= 60);
  assert.ok(
    cards.filter((c) => c.when !== undefined).length >= cards.length / 3,
  );
  const g = initial();
  sign(g);
  for (const c of cards) {
    assert.ok(c.choices.length >= 2 && c.choices.length <= 3);
    g.week = c.max + 1;
    assert.equal(eligible(g, c), false);
  }
  const wifi = cards.find((c) => c.when === 7)!;
  g.phase = wifi.phase;
  g.day = wifi.min;
  assert.equal(eligible(g, wifi), false);
  g.weights[1][7] = 0;
  assert.equal(eligible(g, wifi), true);
});
test("planning, 3 build days, 2 open days and breakdown; retained bookings", () => {
  const g = initial();
  sign(g);
  let steps = 0;
  while (g.phase !== "results" && steps++ < 100) {
    if (g.card >= 0) {
      const id = g.card;
      advanceGame(g);
      assert.equal(g.card, id);
      decide(g, 0);
    }
    if (g.incidents.length) dispatch(g, 0, g.incidents[0]);
    advanceGame(g, true);
  }
  assert.equal(g.phase, "results");
  assert.ok(g.resolved > 0);
  const next = nextEdition(g, false);
  assert.ok(next.stands.length > 0);
  assert.equal(next.cash, g.cash);
  assert.equal(next.edition, 2);
});
