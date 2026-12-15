import assert from "node:assert/strict";
import test from "node:test";
import {
  decode,
  encode,
  initial,
  mood,
  roundState,
  sign,
  type Staff,
} from "../src/engine/game.ts";
import { conductCase } from "../src/engine/hr.ts";
import { activity, tick } from "../src/engine/office.ts";
import { skillFor, styles } from "../src/engine/personality.ts";
import { doAction } from "../src/engine/wellbeing.ts";

// Both the profile and the crew panel show rounded scores, including the
// role-adjusted skill and the overall mood derived from seven other levels.
function checkLevels(s: Staff) {
  const scores = [
    s.pressure,
    skillFor(s),
    s.energy,
    s.morale,
    ...s.needs,
    mood(s),
  ];
  assert.ok(scores.every((n) => n >= 0 && n <= 100));
  const perfect = scores.filter((n) => Math.round(n) === 100);
  assert.ok(
    perfect.length <= 1,
    `Staff ${s.id} has scores ${scores.join(", ")}`,
  );
}

test("Loading high-level staff preserves HR cases and gives each employee their own maximum", () => {
  const g = initial();
  sign(g);
  for (const s of g.team) {
    s.needs.fill(100);
    s.energy = 100;
    s.morale = 100;
  }
  for (const s of g.team.slice(0, 2)) {
    s.profile = [...styles.Driven];
    s.skill = 95;
  }
  g.team[0].pressure = 100;
  g.team[3].energy = 80;
  g.team[4].energy = g.team[4].morale = 80;
  // Read a pre-limit save directly, bypassing any future write-time checks.
  const restored = decode(JSON.stringify(g));
  const [underReview, expert, rested, happy, comfortable] = restored.team;
  assert.equal(conductCase(restored)?.hr, underReview.id);
  assert.equal(underReview.pressure, 100);
  assert.equal(skillFor(underReview), 99);
  assert.equal(underReview.skill, 95);
  assert.equal(skillFor(expert), 100);
  assert.equal(rested.energy, 100);
  assert.equal(happy.morale, 100);
  assert.equal(comfortable.needs[0], 100);
  restored.team.forEach(checkLevels);
  assert.deepEqual(decode(encode(restored)).team, restored.team);
});

test("A true maximum outranks rounded values and cannot also round overall mood to 100", () => {
  const g = initial();
  const [focused, rested, near, unchanged] = g.team;
  const before = structuredClone(unchanged);
  focused.energy = 99.8;
  focused.morale = 99.5;
  focused.needs[3] = 100;
  rested.energy = 100;
  rested.morale = 99.49;
  rested.needs.fill(99.49);
  near.energy = 99.6;
  near.morale = 99.7;
  near.needs.fill(99.5);
  roundState(g);
  assert.equal(focused.needs[3], 100);
  assert.equal(rested.energy, 100);
  assert.equal(Math.round(mood(rested)), 99);
  assert.deepEqual(unchanged, before);
  g.team.forEach(checkLevels);
});

test("A promotion in effective skill or a raise cannot leave two maximum levels", () => {
  const g = initial();
  sign(g);
  const [seller, colleague] = g.team;
  seller.profile = [...styles.Driven];
  seller.skill = 85;
  seller.morale = 100;
  assert.equal(skillFor(seller), 99);
  assert.ok(doAction(g, seller.id, "train"));
  assert.equal(skillFor(seller), 100);
  checkLevels(seller);

  colleague.energy = 100;
  colleague.morale = 99.45;
  colleague.needs[4] = 99.4;
  assert.ok(doAction(g, colleague.id, "raise"));
  assert.equal(colleague.energy, 100);
  checkLevels(colleague);
});

test("A change of department can raise skill to 100 without duplicating a full focus bar", () => {
  const g = initial();
  const s = g.team[0];
  s.profile = [...styles.Driven];
  s.skill = 90;
  s.dep = 2;
  s.needs[3] = 100;
  assert.ok(skillFor(s) < 100);
  s.dep = 0;
  roundState(g);
  assert.equal(skillFor(s), 100);
  checkLevels(s);
});

test("The midweek activity boost respects the same limit at every game speed", () => {
  const g = initial();
  sign(g);
  const s = g.team[0];
  s.energy = 100;
  s.needs[activity(s, g.week)] = 95;
  const fast = structuredClone(g);
  for (let i = 0; i < 40; i++) {
    tick(g, 1);
    checkLevels(s);
  }
  tick(fast, 40);
  assert.deepEqual(fast.team, g.team);
});
