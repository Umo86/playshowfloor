import assert from "node:assert/strict";
import test from "node:test";
import { briefing, rule } from "../src/engine/director.ts";
import {
  type Game,
  decode,
  encode,
  forecast,
  hire,
  initial,
  report,
  sign,
} from "../src/engine/game.ts";
import { week } from "../src/engine/planning.ts";
import { record, renewals, startNext } from "../src/engine/progression.ts";
import { advanceStage } from "../src/engine/show.ts";

const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);

function playUntil(
  g: Game,
  phase: "close" | "results",
  choice: number,
  reload = false,
) {
  for (let step = 0; step < 25 && g.phase !== phase; step++) {
    const decision = briefing(g);
    if (decision) {
      assert.equal(decision.choices.length, 2, decision.title);
      if (reload) {
        g = decode(encode(g));
        assert.equal(g.simple, true);
        assert.deepEqual(briefing(g), decision);
      }
      assert.ok(rule(g, choice), decision.title);
      assert.equal(rule(g, choice), false, "A choice can only be applied once");
      assert.ok(g.rulings.length <= 10, "Too many decisions in one show");
    } else if (g.phase === "plan") week(g, true);
    else advanceStage(g);
  }
  assert.equal(g.phase, phase);
  return g;
}

function finish(initialGame: Game, choice: number, reload = false) {
  const g = playUntil(initialGame, "results", choice, reload);
  assert.ok(g.rulings.some((r) => r.week > 0));
  assert.equal(g.rulings.filter((r) => r.week === 0).length, 3);
  const result = report(g);
  assert.ok(result.visitors > 0 && result.sqm > 0);
  close(g.paidHire, hire(g));
  close(result.profit, g.cash - g.opening);
  close(result.profit, g.received - g.cost);
  assert.deepEqual(forecast(g), {
    income: g.received,
    costs: g.cost,
    profit: result.profit,
    committed: 0,
  });
  return g;
}

test("Simple career resumes at decisions and carries Spring and Autumn into the next year", () => {
  const g = initial(1742, true);
  sign(g);
  const uninterrupted = finish(structuredClone(g), 0);
  const spring = finish(g, 0, true);
  assert.deepEqual(record(spring), record(uninterrupted));
  assert.deepEqual(spring.stands, uninterrupted.stands);
  assert.ok(report(spring).profit > 0);

  const autumn = startNext(decode(encode(spring)));
  assert.equal(autumn.simple, true);
  assert.equal(autumn.season, "Autumn");
  assert.equal(autumn.year, spring.year);
  assert.equal(autumn.week, 26);
  assert.equal(autumn.returning, renewals(spring));
  assert.equal(autumn.stands.length, autumn.returning);
  assert.equal(autumn.rulings.length, 0);
  close(autumn.opening, spring.cash + autumn.investment);

  const end = finish(autumn, 1, true);
  const next = startNext(decode(encode(end)));
  assert.equal(next.simple, true);
  assert.equal(next.season, "Spring");
  assert.equal(next.year, spring.year + 1);
  assert.deepEqual(next.career, [record(spring), record(end)]);
});

test("Paying the team to stay earns exactly the extra bookings promised at breakdown", () => {
  const g = initial(1742, true);
  sign(g);
  playUntil(g, "close", 0);
  const offer = briefing(g)?.choices[0];
  assert.ok(offer?.renew && offer.cash < 0);
  const promised = Number(offer.outcome?.match(/\d+/)?.[0]);
  assert.ok(promised > 0);

  const ordinary = playUntil(structuredClone(g), "results", 1);
  const extended = playUntil(g, "results", 0);
  close(extended.cash - ordinary.cash, offer.cash);
  close(report(extended).score, report(ordinary).score);
  assert.equal(
    startNext(extended).returning - startNext(ordinary).returning,
    promised,
  );
});

test("Changing the rate updates the forecast without repricing existing stands or advancing time", () => {
  const g = initial(1742, true);
  sign(g);
  week(g, true);
  assert.ok(rule(g, 0));
  assert.ok(g.stands.length > 0);
  const booked = structuredClone(g.stands);
  const original = forecast(g);
  g.price += 55;
  const snapshot = encode(g);
  const updated = forecast(g);
  assert.equal(encode(g), snapshot);
  assert.notEqual(updated.income, original.income);
  assert.notEqual(updated.profit, original.profit);
  close(updated.profit, updated.income - updated.costs);
  close(updated.committed, original.committed);
  assert.deepEqual(forecast(decode(snapshot)), updated);
  week(g, true);
  assert.ok(g.stands.length > booked.length);
  for (const { id, value } of booked)
    assert.equal(g.stands.find((s) => s.id === id)?.value, value);
});

test("Legacy company branding is discarded without changing the event or its bookings", () => {
  const g = initial(123, true);
  sign(g);
  week(g, true);
  const old = JSON.stringify({
    ...g,
    company: "Old organiser",
    companyLogo: "data:image/png;base64,old",
  });
  const restored = decode(old);
  assert.equal("company" in restored, false);
  assert.equal("companyLogo" in restored, false);
  assert.equal(restored.logo, g.logo);
  assert.equal(restored.name, g.name);
  assert.deepEqual(restored.stands, g.stands);
  assert.equal(restored.cash, g.cash);
});
