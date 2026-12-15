import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  sign,
  decode,
  encode,
  weekly,
  power,
  sum,
  settle,
} from "../src/engine/game.ts";
import {
  allocate,
  skillFor,
  styles,
  pressureRate,
  validProfile,
  workStyle,
  strain,
} from "../src/engine/personality.ts";
import { startNext } from "../src/engine/progression.ts";
import { briefing, rule } from "../src/engine/director.ts";
import { week } from "../src/engine/planning.ts";
import { liveSales } from "../src/engine/tycoon.ts";

test("every slider conserves 100 whole points and honours locks", () => {
  for (const p of Object.values(styles)) {
    assert.ok(validProfile(p));
    for (let i = 0; i < 5; i++)
      for (let target = -1; target <= 41; target++) {
        const next = allocate(p, i, target);
        assert.ok(validProfile(next));
        assert.equal(next[i], Math.max(0, Math.min(40, target)));
        const fixed = allocate(p, i, target, [0, 1, 3]);
        assert.ok(validProfile(fixed));
        for (const key of [0, 1, 3]) assert.equal(fixed[key], p[key]);
      }
  }
  for (let id = 0; id < 100; id++)
    assert.ok(validProfile(workStyle(id).profile));
});
test("sales, operations, morale and energy reflect the five scores", () => {
  const base = initial();
  sign(base);
  const team = base.team;
  for (const s of team) s.profile = [...styles.Balanced];
  const sales = structuredClone(base);
  const seller = sales.team[0];
  seller.profile = [...styles.Driven];
  assert.ok(skillFor(seller) > 70);
  assert.ok(power(seller) > power(team[0]));
  liveSales(sales, 6);
  liveSales(base, 6);
  assert.equal(sales.stands[0].size, 18);
  assert.equal(base.stands[0].size, 12);
  const organised = structuredClone(base);
  organised.director.profile = [...styles.Planner];
  assert.ok(sum(organised, 2) > sum(base, 2));
  const mentor = structuredClone(base);
  mentor.team[0].profile = [...styles.Mentor];
  weekly(mentor);
  weekly(base);
  assert.ok(mentor.team[0].morale > base.team[0].morale);
  assert.ok(mentor.team[0].energy > base.team[0].energy);
  assert.equal(pressureRate(styles.Balanced), 0);
  const w = workStyle();
  strain(w, true);
  assert.ok(w.pressure > 0);
  strain(w, false, true);
  assert.equal(w.pressure, 0);
});
function reachCase(director = false) {
  const g = initial();
  const target = director ? g.director : g.team[0];
  target.profile = [...styles.Driven];
  sign(g);
  for (let i = 0; i < 15 && briefing(g)?.hr === undefined; i++) {
    if (briefing(g)) rule(g, 0);
    week(g, true);
  }
  assert.equal(briefing(g)?.hr, director ? -1 : 0);
  assert.equal(target.pressure, 100);
  return g;
}
test("a conduct case pauses play and coaching resolves pressure at a performance cost", () => {
  const g = reachCase();
  const s = g.team[0],
    before = skillFor(s);
  const weekNumber = g.week;
  week(g, true);
  assert.equal(g.week, weekNumber);
  assert.equal(briefing(g)?.choices.length, 2);
  assert.ok(rule(g, 0));
  assert.equal(rule(g, 0), false);
  assert.ok(skillFor(s) < before);
  assert.equal(pressureRate(s.profile), 0);
  assert.ok(validProfile(s.profile));
  assert.equal(s.pressure, 0);
  assert.equal(s.warned, false);
});
test("warning survives reload and dismissal removes only the named employee", () => {
  const g = reachCase();
  rule(g, 1);
  const saved = decode(encode(g));
  assert.ok(saved.team[0].warned);
  const subject = saved.team[0];
  for (let i = 0; i < 15 && briefing(saved)?.hr === undefined; i++) {
    if (briefing(saved)) rule(saved, 0);
    week(saved, true);
  }
  assert.equal(briefing(saved)?.hr, subject.id);
  const cash = saved.cash;
  assert.ok(rule(saved, 1));
  assert.equal(saved.team.length, 6);
  assert.equal(
    saved.team.some((s) => s.id === subject.id),
    false,
  );
  assert.ok(saved.dismissed.includes(subject.id));
  assert.ok(Math.abs(saved.cash - cash + subject.pay / 13) < 0.01);
  assert.equal(rule(saved, 1), false);
});
test("a director can be replaced without losing the show or moving the clock", () => {
  const g = reachCase(true);
  rule(g, 1);
  assert.equal(g.director.warned, true);
  week(g);
  g.director.pressure = 100;
  const count = g.stands.length;
  assert.equal(briefing(g)?.hr, -1);
  rule(g, 1);
  const n = decode(encode(g));
  assert.ok(n.replacement);
  assert.equal(n.player, "");
  assert.equal(n.stands.length, count);
  assert.equal(n.team.length, 7);
  week(n, true);
  assert.equal(n.week, g.week);
  assert.equal(n.director.warned, false);
});
test("profiles carry into autumn and legacy setup saves open on the same task", () => {
  const old = initial();
  old.step = 3;
  const legacy = JSON.stringify(old, (k, v) =>
    [
      "director",
      "profile",
      "pressure",
      "warned",
      "dismissed",
      "replacement",
    ].includes(k)
      ? undefined
      : v,
  );
  const g = decode(legacy);
  assert.equal(g.step, 4);
  assert.deepEqual(g.team[0].profile, styles.Balanced);
  g.team[0].profile = [...styles.Mentor];
  g.director.profile = [...styles.Planner];
  g.director.warned = true;
  sign(g);
  settle(g);
  const next = startNext(g);
  assert.deepEqual(next.director, g.director);
  assert.deepEqual(next.team[0].profile, styles.Mentor);
  next.team[0].profile[0] = 41;
  assert.throws(() => decode(encode(next)));
  g.director.profile[2]++;
  assert.throws(() => decode(encode(g)));
});
