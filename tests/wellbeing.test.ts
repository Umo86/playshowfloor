import assert from "node:assert/strict";
import test from "node:test";
import { tick } from "../src/engine/office.ts";
import { costs, furniture, needs } from "../src/data/config.ts";
import {
  initial,
  sign,
  weekly,
  payroll,
  power,
  encode,
  decode,
} from "../src/engine/game.ts";
import {
  actions,
  actionBlock,
  officeBenefit,
  buyFurniture,
  doAction,
  weeklyWellbeing,
} from "../src/engine/wellbeing.ts";

function planning() {
  const g = initial();
  sign(g);
  return g;
}

test("Every office purchase delivers the advertised boosts immediately and each working week", () => {
  const relevant = [3, 1, 2, 0, 0, 3, 0];
  assert.equal(relevant.length, furniture.length);
  for (const [index, label] of furniture.entries()) {
    const g = planning();
    const { cash, cost } = g;
    const before = structuredClone(g.team);
    const preview = officeBenefit(g, index);
    assert.equal(preview.blocked, "");
    const feedback = buyFurniture(g, index);
    assert.ok(feedback.includes(label));
    assert.ok(feedback.includes(preview.now.replace("Up to ", "")));
    assert.equal(g.feed[0], feedback);
    assert.equal(g.cash, cash - costs[index]);
    assert.equal(g.cost, cost + costs[index]);
    assert.deepEqual(g.office, [index]);
    for (const [i, s] of g.team.entries()) {
      assert.ok(s.morale > before[i].morale);
      assert.ok(s.needs[relevant[index]] > before[i].needs[relevant[index]]);
      assert.equal(s.lastCare, "");
    }
    const saved = decode(encode(g));
    assert.ok(officeBenefit(saved, index).blocked);
    const snapshot = encode(saved);
    assert.equal(buyFurniture(saved, index), "");
    assert.equal(encode(saved), snapshot);

    const baseline = structuredClone(saved);
    baseline.office = [];
    weekly(saved);
    weekly(baseline);
    const levels = (s: (typeof g.team)[number]) => [
      s.morale,
      s.energy,
      ...s.needs,
    ];
    const labels = ["morale", "energy", ...needs.map((n) => n.toLowerCase())];
    for (const [s, ref, advertised] of [
      [g.team[0], before[0], preview.now],
      [saved.team[0], baseline.team[0], preview.weekly],
    ] as const) {
      const start = levels(ref);
      const gains = levels(s).map(
        (v, i) => Math.round((v - start[i]) * 10) / 10,
      );
      assert.ok(gains[0] > 0 && gains[relevant[index] + 2] > 0);
      for (const [j, gain] of gains.entries()) {
        if (gain)
          assert.ok(advertised.includes(`+${gain} ${labels[j]}`), advertised);
      }
    }
  }
});

test("Office benefits respect affordability, attendance and high existing levels", () => {
  const g = planning();
  g.cash = 319;
  const snapshot = encode(g);
  assert.equal(buyFurniture(g, 3), "");
  assert.equal(buyFurniture(g, -1), "");
  assert.equal(encode(g), snapshot);
  g.cash = 320;
  const [joining, away, ready] = g.team;
  joining.wait = 1;
  away.off = true;
  ready.morale = 94;
  ready.needs[0] = 97;
  const absent = structuredClone([joining, away]);
  const receipt = buyFurniture(g, 3);
  const present = g.team.length - 2;
  const rounded = (gain: number) => Math.round((gain * 10) / present) / 10;
  assert.ok(
    receipt.includes(
      `+${rounded(2 * present - 1)} morale, +${rounded(4 * present - 4)} comfort`,
    ),
  );
  assert.deepEqual([joining, away], absent);
  assert.equal(g.cash, 0);
  assert.equal(ready.morale, 95);
  assert.equal(ready.needs[0], 97);
  const unfurnished = structuredClone(g);
  unfurnished.office = [];
  weekly(g);
  weekly(unfurnished);
  assert.deepEqual(g.team.slice(0, 2), unfurnished.team.slice(0, 2));
  weekly(g);
  weekly(unfurnished);
  for (const i of [0, 1])
    assert.ok(g.team[i].morale > unfurnished.team[i].morale);
});

test("Modest gestures affect different needs, cost money once and survive a reload", () => {
  const g = planning();
  const s = g.team[0];
  const { cash, cost } = g;
  const before = structuredClone(s);
  const repeat = decode(encode(g));
  assert.ok(doAction(g, s.id, "coffee"));
  assert.ok(doAction(repeat, s.id, "coffee"));
  assert.deepEqual(repeat.team[0], s);
  assert.equal(g.cash, cash - 35);
  assert.equal(g.cost, cost + 35);
  assert.equal(s.energy, before.energy);
  assert.deepEqual(s.needs, before.needs);
  const saved = decode(encode(g));
  const snapshot = encode(saved);
  for (const a of actions) assert.equal(doAction(saved, s.id, a.key), false);
  assert.equal(encode(saved), snapshot);
  const colleague = saved.team[1];
  const morale = colleague.morale;
  assert.ok(doAction(saved, colleague.id, "praise"));
  assert.equal(saved.cash, cash - 35 - 50);
  assert.equal(saved.cost, cost + 35 + 50);
  assert.ok(!doAction(saved, colleague.id, "praise"));
  assert.equal(saved.cash, cash - 35 - 50);
  assert.equal(colleague.morale, morale);
  tick(saved, 1);
  assert.equal(colleague.morale, morale + 1);
  assert.equal(saved.team[0].energy, before.energy + 1);
  assert.equal(saved.team[0].needs[1], before.needs[1] + 1);
  assert.equal(saved.team[0].lastCare, "");
  tick(saved, 3);
  assert.equal(saved.team[0].energy, before.energy + 1);
  assert.equal(colleague.morale, morale + 1);
  weekly(saved);
  assert.equal(saved.team[0].lastCare, "");
  const focus = saved.team[0].needs[3];
  const balance = saved.cash;
  assert.ok(doAction(saved, s.id, "focus"));
  assert.ok(saved.team[0].needs[3] >= focus + 12);
  assert.equal(saved.cash, balance - 180);
});

test("Busy weeks gradually drain energy and focus. Office improvements reduce fatigue", () => {
  const g = planning();
  const furnished = structuredClone(g);
  furnished.office = [0, 1, 2, 3, 4, 5, 6];
  const s = g.team[0];
  const original = structuredClone(s);
  const series = [];
  for (let i = 0; i < 22; i++) {
    weekly(g);
    weekly(furnished);
    series.push(s.energy);
  }
  assert.ok(series[0] > series[10] && series[10] > series[21]);
  assert.ok(s.energy < original.energy - 25 && s.energy > 23);
  assert.ok(s.needs[3] < original.needs[3] - 20 && s.needs[3] > 15);
  assert.ok(furnished.team[0].energy > s.energy);
  assert.ok(furnished.team[0].needs[3] > s.needs[3]);
  assert.ok(
    new Set(g.team.map((member) => Math.round(member.energy))).size > 1,
  );
});

test("A paid holiday costs a working week and restores focus and energy on return", () => {
  const g = planning(),
    s = g.team[0];
  s.energy = 34;
  s.needs[3] = 27;
  s.pressure = 60;
  s.over = 2;
  const wages = payroll(g);
  assert.ok(doAction(g, s.id, "leave"));
  assert.equal(s.energy, 34);
  assert.equal(s.away, "On holiday");
  assert.equal(s.weeksAway, 1);
  assert.equal(s.over, 0);
  assert.equal(power(s), 0);
  assert.equal(payroll(g), wages);
  const saved = decode(encode(g));
  assert.equal(doAction(saved, s.id, "overtime"), false);
  weekly(saved);
  const rested = saved.team[0];
  assert.equal(rested.off, false);
  assert.equal(rested.away, "");
  assert.equal(rested.weeksAway, 0);
  assert.ok(power(rested) > 0);
  assert.ok(rested.energy > 65 && rested.energy < 100);
  assert.ok(rested.needs[3] > 53 && rested.needs[3] < 100);
  assert.ok(rested.pressure < s.pressure);
  assert.equal(rested.lastCare, "");
});

test("Extended leave eases strain without filling every need to 100", () => {
  for (const reason of [
    "Off sick",
    "Recovering from surgery",
    "Parental leave",
  ]) {
    const g = planning(),
      s = g.team[0];
    s.off = true;
    s.weeksAway = 12;
    s.away = reason;
    s.energy = 21;
    s.morale = 33;
    s.needs[3] = 14;
    for (let i = 0; i < 12; i++) weeklyWellbeing(s, g, () => 0.5);
    assert.ok(s.energy > 21 && s.energy <= 80);
    assert.ok(s.morale > 33 && s.morale <= 80);
    assert.ok(s.needs[3] > 14 && s.needs[3] <= 80);
    assert.ok(s.needs.every((n) => n >= 0 && n < 100));
    assert.equal(doAction(g, s.id, "leave"), false);
  }
});

test("Overtime boosts output at a cost and cannot be stacked", () => {
  const g = planning(),
    s = g.team[0];
  const calm = structuredClone(g);
  const output = power(s);
  assert.ok(doAction(g, s.id, "overtime"));
  assert.ok(power(s) > output);
  weekly(g);
  weekly(calm);
  assert.equal(s.over, 2);
  assert.equal(doAction(g, s.id, "overtime"), false);
  assert.ok(s.energy < calm.team[0].energy - 10);
  assert.ok(s.morale < calm.team[0].morale);
  assert.ok(s.needs[3] < calm.team[0].needs[3]);
  assert.ok(doAction(g, s.id, "leave"));
  assert.equal(s.over, 0);
});

test("Joining dates, cash, training caps and recurring pay affect available actions", () => {
  const g = planning(),
    s = g.team[0];
  g.cash = 0;
  for (const key of ["coffee", "focus", "train"] as const) {
    assert.ok(actionBlock(g, s, key));
    assert.equal(doAction(g, s.id, key), false);
  }
  assert.equal(s.lastCare, "");
  s.wait = 2;
  assert.equal(doAction(g, s.id, "checkin"), false);
  s.wait = 0;
  g.cash = 10000;
  s.skill = 94;
  assert.ok(doAction(g, s.id, "train"));
  assert.equal(s.skill, 95);
  assert.equal(g.cash, 7200);
  weekly(g);
  assert.equal(doAction(g, s.id, "train"), false);
  const salary = s.pay;
  const costs = g.cost;
  assert.ok(doAction(g, s.id, "raise"));
  assert.equal(s.pay, salary + 2000);
  assert.equal(g.cost, costs);
});

test("One conversation uses one hour, reducing pressure and focus once, even at speed", () => {
  const g = planning();
  const s = g.team[0];
  s.pressure = 23;
  const before = structuredClone(s);
  assert.ok(doAction(g, s.id, "checkin"));
  assert.equal(doAction(g, s.id, "coffee"), false);
  assert.equal(doAction(g, s.id, "checkin"), false);
  const copy = decode(encode(g));
  tick(g, 1);
  assert.equal(s.pressure, 22);
  assert.equal(s.needs[3], before.needs[3] - 1);
  assert.equal(s.needs[2], before.needs[2] + 1);
  assert.equal(s.lastCare, "");
  tick(g, 12);
  tick(copy, 13);
  assert.deepEqual(copy.team, g.team);
  assert.equal(s.pressure, 22);
  assert.ok(doAction(g, s.id, "coffee"));
  assert.equal(doAction(g, s.id, "train"), false);
  tick(g, 1);
  assert.equal(s.energy, before.energy + 1);
});
