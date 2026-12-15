import assert from "node:assert/strict";
import test from "node:test";
import { briefing, rule } from "../src/engine/director.ts";
import { decode, encode, initial, report, sign } from "../src/engine/game.ts";
import { week } from "../src/engine/planning.ts";
import { sideEventBrief } from "../src/engine/sideEvents.ts";

test("Side events come from an available marketing lead and fit the audience", () => {
  const g = initial(1742, true);
  const [executive, manager] = g.team.filter((s) => s.dep === 1);
  manager.customName = "Sam Stanton";
  executive.customName = "Grace Field";
  const offer = sideEventBrief(g);
  assert.ok(offer.text.includes(manager.customName));
  assert.deepEqual(sideEventBrief(decode(encode(g))), offer);
  manager.off = true;
  const backup = sideEventBrief(g);
  assert.ok(backup.text.includes(executive.customName));
  assert.ok(!backup.text.includes(manager.customName));
  executive.wait = 1;
  const external = sideEventBrief(g);
  assert.ok(!external.text.includes(executive.customName));
  assert.ok(!external.text.includes(manager.customName));
  assert.equal(external.title, offer.title);
  assert.notEqual(sideEventBrief({ ...g, type: 3 }).title, offer.title);
  assert.notEqual(sideEventBrief({ ...g, edition: 2 }).title, offer.title);
  assert.notEqual(
    sideEventBrief({ ...g, seed: g.seed + 1 }).title,
    offer.title,
  );
});

test("Accepting a side event pays once and costs energy, declining keeps the original show", () => {
  for (const type of [0, 3]) {
    const g = initial(1742, true);
    g.type = type;
    g.price = type === 3 ? 265 : 350;
    sign(g);
    for (let i = 0; i < 12 && briefing(g)?.kind !== "programme"; i++) {
      if (briefing(g)) assert.ok(rule(g, 0));
      else week(g, true);
    }
    const b = briefing(g);
    assert.equal(b?.kind, "programme");
    assert.equal(b.choices.length, 2);
    const choice = b.choices[0];
    const staff = g.team.find((s) => !s.wait && !s.off && s.energy > 10)!;
    const energy = staff.energy;
    const before = report(g);
    const declined = decode(encode(g));
    assert.ok(rule(declined, 1));
    assert.deepEqual(report(declined), before);
    assert.ok(rule(g, 0));
    assert.equal(rule(g, 0), false);
    assert.equal(g.cash - declined.cash, choice.cash);
    assert.ok(g.cash > declined.cash);
    assert.equal(g.reach - declined.reach, choice.visitors);
    assert.equal(g.bonus - declined.bonus, choice.score);
    assert.ok(report(g).visitors > before.visitors);
    assert.ok(staff.energy < energy);
    const resumed = decode(encode(g));
    assert.equal(briefing(resumed), undefined);
    for (let i = 0; i < 12 && resumed.phase === "plan"; i++) {
      if (briefing(resumed)) assert.ok(rule(resumed, 0));
      else week(resumed, true);
    }
    assert.equal(resumed.phase, "build");
    assert.equal(
      resumed.rulings.filter((r) => r.kind === "programme").length,
      1,
    );
  }
});
