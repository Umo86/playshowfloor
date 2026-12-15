import test from "node:test";
import assert from "node:assert/strict";
import {
  capacity,
  marketing,
  chance,
  operations,
  results,
  salary,
  random,
} from "../src/engine/formulas.ts";

function close(actual: number, expected: number, tolerance = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

test("capacity is 48% of gross floor area", () => {
  assert.equal(capacity(5_000), 2_400);
  assert.equal(capacity(0), 0);
});

test("marketing applies team and reputation multipliers, then registration curve and turnout", () => {
  const got = marketing(100_000, 10_000, 60, 100_000, 50, 20_000);
  const teamFactor = 0.7 + 0.3 * Math.min(1.3, 60 / (100_000 / 1_000));
  const effective = 100_000 + 10_000 * teamFactor * (0.8 + (0.4 * 50) / 100);
  const registrations = 20_000 * (1 - Math.exp(-effective / 300_000));
  close(got.effective, effective);
  close(got.registrations, registrations);
  close(got.visitors, registrations * 0.45);
});

test("marketing caps the team factor at 1.3", () => {
  const got = marketing(0, 1_000, 500, 1_000, 0, 1_000);
  const effective = 1_000 * (0.7 + 0.3 * 1.3) * 0.8;
  close(got.effective, effective);
  close(got.registrations, 1_000 * (1 - Math.exp(-effective / 300_000)));
});

test("sales chance respects price clamp, reputation, lead saturation and timing bands", () => {
  const calculate = (week: number, price: number, registrations: number) => {
    const timing = week < 13 ? 1.3 : week <= 36 ? 1 : 0.8;
    return (
      0.048 *
      (60 / 60) *
      clamp((100 / price) ** 2, 0.3, 1.6) *
      (0.75 + (0.8 * 50) / 100) *
      (0.7 + 0.6 * Math.min(1, registrations / (2_400 * 2))) *
      timing *
      (1 - 2 / 10)
    );
  };
  close(
    chance(60, 100, 100, 50, 2_400, 2_400, 2, 52, 2, 10),
    calculate(52, 100, 2_400),
  );
  close(
    chance(60, 100, 1, 50, 4_800, 2_400, 2, 36, 2, 10),
    calculate(36, 1, 4_800),
  );
  close(
    chance(60, 100, 1_000, 50, 0, 2_400, 2, 12, 2, 10),
    calculate(12, 1_000, 0),
  );
});

test("operations calculates need, capped budget and team quality, emergency cost and refunds", () => {
  const got = operations(5_000, 145_000, 120, 500_000);
  const need = 35_000 + 5_000 * 45;
  const quality =
    Math.min(1.15, 145_000 / need) * Math.min(1.1, 120 / (5_000 * 0.06 + 20));
  assert.equal(got.need, need);
  close(got.quality, quality);
  assert.equal(got.emergencyCost, Math.max(0, need - 145_000) * 1.5);
  close(got.refunds, 500_000 * 0.35 * Math.max(0, 0.75 - quality));
});

test("operations caps overfunding and returns no emergency charge or refunds at high quality", () => {
  const got = operations(1_000, 1_000_000, 1_000, 200_000);
  const need = 35_000 + 1_000 * 45;
  assert.equal(got.need, need);
  close(got.quality, 1.15 * 1.1);
  assert.equal(got.emergencyCost, 0);
  assert.equal(got.refunds, 0);
});

test("results computes sponsorship, bounded exhibitor score and rebooking", () => {
  const got = results(500_000, 5_000, 2_400, 1_000, 2, 0.9, 100, 100, 30);
  const sponsorship = 500_000 * 0.12 * Math.min(1.2, 5_000 / (2_400 * 3));
  const score = clamp(
    55 * Math.min(1.1, 5_000 / 1_000 / 2) +
      45 * Math.min(1, 0.9) -
      60 * Math.max(0, 100 / 100 - 1.1),
    0,
    100,
  );
  close(got.sponsorship, sponsorship);
  close(got.exhibitorScore, score);
  close(got.rebookRate, clamp((score - 40) / 70, 0, 0.75));
  close(got.newReputation, 0.5 * 30 + 0.5 * score);
});

test("results clamps low/high scores and rebooking rate", () => {
  const low = results(0, 0, 10_000, 10_000, 100, 0, 1_000, 10, 0);
  const high = results(1_000_000, 1_000_000, 1, 1, 1, 1, 1, 1_000, 100);
  assert.equal(low.exhibitorScore, 0);
  assert.equal(low.rebookRate, 0);
  assert.equal(high.exhibitorScore, 100);
  assert.equal(high.rebookRate, 0.75);
});

test("salary uses the role base and skill multiplier", () => {
  assert.equal(salary(60, false), 32_000);
  assert.equal(salary(60, true), 36_000);
  assert.equal(salary(20, false), 19_200);
  assert.equal(salary(95, true), 48_600);
});

test("seeded random generator repeats its sequence and stays in [0, 1)", () => {
  const first = random(1742);
  const second = random(1742);
  const a = Array.from({ length: 20 }, () => first());
  const b = Array.from({ length: 20 }, () => second());
  assert.deepEqual(a, b);
  for (const value of a) {
    assert.ok(value >= 0 && value < 1, `out of range: ${value}`);
  }
  assert.notDeepEqual(
    a,
    Array.from({ length: 20 }, (_, i) => random(2341 + i)()),
  );
});
