import assert from "node:assert/strict";
import test from "node:test";
import { remainingCosts, runningCosts } from "../src/engine/accounts.ts";
import { briefing, rule } from "../src/engine/director.ts";
import {
  decode,
  encode,
  initial,
  power,
  settle,
  sign,
  staffName,
  weekly,
} from "../src/engine/game.ts";
import {
  isLifeKind,
  lifeBrief,
  lifeKind,
  startLife,
  handleLife,
} from "../src/engine/life.ts";
import { playTime, week } from "../src/engine/planning.ts";
import { startNext } from "../src/engine/progression.ts";

test("Life events vary by seed and edition and leave room for the rest of the show", () => {
  const seen = new Set<string>();
  for (const simple of [false, true])
    for (let seed = 0; seed < 32; seed++) {
      const g = initial(seed, simple);
      sign(g);
      for (const n of [52, 26]) {
        g.planningWeeks = n;
        g.edition = n === 52 ? 1 : 2;
        const occasions = [];
        for (g.week = n; g.week > 0; g.week--) {
          const kind = lifeKind(g);
          if (!kind) continue;
          assert.ok(isLifeKind(kind));
          assert.equal(lifeKind(decode(encode(g))), kind);
          assert.ok(
            (n === 52 && [36, 35, 34, 33].includes(g.week)) ||
              [9, 8, 7].includes(g.week),
          );
          seen.add(kind);
          occasions.push(kind);
        }
        assert.equal(occasions.length, n === 52 ? 2 : 1);
        assert.equal(new Set(occasions).size, occasions.length);
      }
    }
  assert.deepEqual([...seen].sort(), ["baby", "illness", "pay", "surgery"]);
});

test("Live play and a week skip pause for the same colleague in either view", () => {
  for (const simple of [false, true]) {
    const live = initial(1742, simple);
    sign(live);
    while (!lifeKind(live)) live.week--;
    const skip = structuredClone(live);
    for (let i = 0; i < 40 && !briefing(live); i++) playTime(live, 1);
    week(skip, true);
    assert.ok(lifeBrief(skip));
    assert.deepEqual(briefing(skip), briefing(live));
    assert.equal(skip.clock, live.clock);
    assert.equal(skip.business.target, live.business.target);
    const stored = encode(live);
    week(live, true);
    assert.equal(encode(live), stored);
    assert.equal(rule(live, 0), true);
    assert.equal(rule(live, 0), false);
    assert.equal(startLife(live, "pay"), false);
  }
});

test("Only an active employee receives a pay offer. Handling it changes that person alone", () => {
  const g = initial();
  sign(g);
  g.week = 28;
  for (const s of g.team) s.wait = 2;
  g.team[0].wait = 0;
  g.team[0].off = true;
  assert.equal(startLife(g, "pay"), false);
  assert.equal(g.business.target, -1);
  const subject = g.team[1];
  subject.wait = 0;
  assert.ok(startLife(g, "pay"));
  assert.equal(g.business.target, subject.id);
  assert.equal(startLife(g, "baby"), false);
  const ask = briefing(g)!;
  assert.ok(ask.title.includes(staffName(subject)));
  assert.match(ask.choices[0].label, /£.*annual/);
  for (const index of [0, 1]) {
    const saved = decode(encode(g));
    assert.ok(rule(saved, index));
    const after = saved.team[1];
    if (index === 0) {
      assert.ok(after.pay > subject.pay);
      assert.ok(after.morale > subject.morale);
    } else {
      assert.equal(after.pay, subject.pay);
      assert.ok(after.morale < subject.morale);
    }
    assert.equal(saved.cash, g.cash);
    assert.deepEqual(
      saved.team.map((s) => s.morale).slice(2),
      g.team.map((s) => s.morale).slice(2),
    );
    assert.equal(saved.business.call, "");
    assert.equal(saved.business.target, -1);
    assert.equal(handleLife(saved, index), false);
  }
});

test("Both responses grant the same paid leave. Agency cover ends with the absence", () => {
  for (const [kind, min, max, away] of [
    ["illness", 1, 3, "Off sick"],
    ["baby", 12, 24, "Parental leave"],
    ["surgery", 4, 10, "Recovering from surgery"],
  ] as const) {
    const g = initial(642, true);
    sign(g);
    g.week = 33;
    assert.ok(startLife(g, kind));
    const other = decode(encode(g));
    assert.deepEqual(briefing(g), briefing(other));
    const id = g.business.target;
    const person = g.team.find((s) => s.id === id)!;
    const uncovered = other.team.find((s) => s.id === id)!;
    const salary = runningCosts(g).staff;
    assert.ok(rule(g, 0));
    assert.ok(rule(other, 1));
    const { weeksAway, coverRate } = person;
    assert.ok(weeksAway >= min && weeksAway <= max);
    assert.ok(person.off && uncovered.off);
    assert.equal(person.away, away);
    assert.equal(uncovered.weeksAway, weeksAway);
    assert.equal(uncovered.coverRate, 0);
    assert.equal(power(uncovered), 0);
    assert.equal(power(person), person.skill * 0.85);
    assert.equal(runningCosts(g).staff, salary);
    assert.equal(runningCosts(other).staff, salary);
    assert.ok(coverRate > 0);
    assert.equal(remainingCosts(g).cover, coverRate * weeksAway);
    assert.equal(remainingCosts(other).cover, 0);
    for (let i = 0; i < weeksAway; i++) {
      assert.equal(person.weeksAway, weeksAway - i);
      assert.equal(person.off, true);
      weekly(g);
    }
    assert.equal(person.weeksAway, 0);
    assert.equal(person.off, false);
    assert.equal(person.covered, false);
    assert.equal(person.coverRate, 0);
    assert.equal(g.paidCosts.cover, coverRate * weeksAway);
    weekly(g);
    assert.equal(g.paidCosts.cover, coverRate * weeksAway);
  }
});

test("Parental leave and cover can span a season without billing the same week twice", () => {
  const g = initial(222, true);
  sign(g);
  g.week = 7;
  assert.ok(startLife(g, "baby"));
  const id = g.business.target;
  rule(g, 0);
  const { weeksAway, coverRate } = g.team.find((s) => s.id === id)!;
  assert.equal(remainingCosts(g).cover, 7 * coverRate);
  while (g.week) weekly(g);
  settle(g);
  const n = startNext(decode(encode(g)));
  const parent = n.team.find((s) => s.id === id)!;
  assert.equal(parent.weeksAway, weeksAway - 7);
  assert.ok(parent.off && parent.covered);
  assert.equal(parent.away, "Parental leave");
  assert.equal(
    g.paidCosts.cover + remainingCosts(n).cover,
    weeksAway * coverRate,
  );
});
