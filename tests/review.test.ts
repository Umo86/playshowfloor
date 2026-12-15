import { advanceStage, stage } from "../src/engine/show.ts";
import { briefing, rule } from "../src/engine/director.ts";
import { frameClock } from "../src/engine/office.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { can, saveSlots } from "../src/data/entitlements.ts";
import {
  initial,
  decode,
  encode,
  sign,
  staffName,
} from "../src/engine/game.ts";
import { names } from "../src/data/people.ts";
import { week } from "../src/engine/planning.ts";
import { venues } from "../src/data/venues.ts";
test("zero-key review has free speeds, no upgrade and one manual slot", () => {
  assert.ok(can("fast") && can("skip"));
  assert.ok(!can("customStaff") && can("furtherEditions"));
  assert.deepEqual(saveSlots(5), [1]);
  assert.equal(venues.filter((v) => v.tier === "Starter").length, 3);
});
test("built-in staff keep distinct roster labels and custom names survive reload", () => {
  // The office shows just the first name, including for later recruits.
  assert.equal(
    new Set(names.map((name) => name.split(" ")[0])).size,
    names.length,
  );
  const g = initial();
  g.team[1].customName = "Robin Evans";
  const saved = decode(encode(g));
  assert.equal(staffName(saved.team[0]), names[0]);
  assert.equal(staffName(saved.team[1]), "Robin Evans");
  assert.equal(staffName({ ...saved.team[2], id: names.length + 2 }), names[2]);
});
test("legacy saves keep the original venue after the starter additions", () => {
  const g = initial();
  g.version = 1;
  g.venue = 1;
  const migrated = decode(encode(g));
  assert.equal(migrated.version, 2);
  assert.equal(venues[migrated.venue].name, "Tidegate Quay");
  assert.equal(venues[migrated.venue].city, "Liverpool");
});
test("planning can reach results with free controls", () => {
  const g = initial();
  sign(g);
  for (let i = 0; i < 55 && g.week; i++) {
    if (briefing(g)) rule(g, 0);
    week(g, true);
  }
  assert.equal(g.phase, "build");
  const seen = new Set();
  for (let i = 0; i < 20 && String(g.phase) !== "results"; i++) {
    seen.add(g.phase);
    const before = stage(g);
    advanceStage(g);
    assert.equal(stage(g), before);
    assert.ok(briefing(g));
    assert.ok(rule(g, 0));
    assert.equal(rule(g, 0), false);
    assert.equal(briefing(decode(encode(g))), undefined);
    advanceStage(g);
  }
  assert.deepEqual([...seen], ["build", "open", "close", "post"]);
  assert.equal(g.phase, "results");
  const cash = g.cash;
  advanceStage(g);
  assert.equal(g.cash, cash);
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

test("holiday cover changes availability and deferred leave survives a reload", () => {
  for (const choice of [0, 1, 2]) {
    let g = initial();
    sign(g);
    g.week = 36;
    assert.match(briefing(g)!.title, /holiday/);
    assert.ok(rule(g, choice));
    g = decode(encode(g));
    const person = g.team.find((s) => s.id === g.rulings.at(-1)?.staffId)!;
    assert.equal(person.off, choice !== 2);
    week(g);
    assert.equal(person.off, false);
    week(g);
    assert.equal(person.off, choice === 2);
    week(g);
    assert.equal(person.off, false);
  }
});
test("overwork triggers a sick call and shared checks trigger a new problem", () => {
  const g = initial();
  sign(g);
  g.week = 25;
  g.team[0].energy = 8;
  week(g);
  assert.match(briefing(g)!.title, /absence/);
  assert.ok(rule(g, 1));
  week(g);
  assert.equal(g.team[0].off, false);
  g.phase = "build";
  g.week = 0;
  g.day = 1;
  g.period = 1;
  rule(g, 1);
  advanceStage(g);
  assert.equal(g.team.filter((s) => s.away === "Off sick").length, 1);
  rule(g, 2);
  advanceStage(g);
  assert.match(briefing(g)!.title, /missed sign-off/);
  assert.equal(
    g.team.some((s) => s.off),
    false,
  );
});
test("all event days have two calls and breakdown affects the debrief", () => {
  for (const days of [2, 3, 4]) {
    const g = initial();
    sign(g);
    g.phase = "open";
    g.days = days;
    g.week = 0;
    g.period = 1;
    for (let i = 0; i < days * 2; i++) {
      assert.equal(g.phase, "open");
      assert.ok(rule(g, 0));
      advanceStage(g);
    }
    assert.equal(g.phase, "close");
    rule(g, 2);
    advanceStage(g);
    rule(g, 0);
    advanceStage(g);
    assert.equal(g.phase, "post");
    assert.match(briefing(g)!.text, /midnight/);
    rule(g, 0);
    advanceStage(g);
    rule(g, 2);
    advanceStage(g);
    assert.equal(g.push, 2);
  }
});
