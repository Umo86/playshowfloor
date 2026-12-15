import test from "node:test";
import assert from "node:assert/strict";
import { initial } from "../src/engine/game.ts";
import { arrange, issues, width } from "../src/engine/plan.ts";
test("layout keeps exits and aisles clear even at high density", () => {
  const g = initial();
  g.stands = Array.from({ length: 260 }, (_, id) => ({
    id,
    size: 9,
    value: 900,
    paid: true,
    shell: true,
  }));
  const items = arrange(g, true);
  assert.equal(items.length, 266);
  assert.equal(issues(items, width(g)).size, 0);
  items[0].x = 0;
  items[1].z = 4;
  Object.assign(items[2], { x: items[3].x, z: items[3].z });
  assert.ok(issues(items, width(g)).size >= 4);
});
