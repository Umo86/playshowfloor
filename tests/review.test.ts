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
  for (let i = 0; i < 55 && g.week; i++) week(g, true);
  assert.equal(g.phase, "results");
});
