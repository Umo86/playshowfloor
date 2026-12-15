import assert from "node:assert/strict";
import test from "node:test";
import { briefing, rule } from "../src/engine/director.ts";
import { initial, sign, encode, decode } from "../src/engine/game.ts";
import {
  supplierBrief,
  supplierQuotes,
  supplierSelection,
} from "../src/engine/suppliers.ts";

test("Supplier bids compare six services, with the operations allowance counted once", () => {
  const g = initial(1742, true);
  const before = encode(g);
  const quotes = supplierQuotes(g);
  const brief = supplierBrief(g);
  assert.equal(brief.kind, "suppliers");
  assert.equal(brief.choices.length, 2);
  assert.equal(quotes[0].allowance, quotes[1].allowance);
  assert.ok(quotes[0].allowance < g.budgets[1]);
  assert.ok(brief.choices[0].cash > 0 && brief.choices[1].cash < 0);
  assert.ok(brief.choices[0].score < brief.choices[1].score);
  assert.ok(brief.choices[0].mood < brief.choices[1].mood);
  assert.ok(brief.choices[0].visitors < brief.choices[1].visitors);
  for (const [index, quote] of quotes.entries()) {
    const c = brief.choices[index];
    assert.equal(quote.lines.length, 6);
    assert.equal(
      quote.total,
      quote.lines.reduce((sum, line) => sum + line.cost, 0),
    );
    assert.equal(c.cash, quote.allowance - quote.total);
    assert.ok(c.label.includes(quote.name));
    assert.ok(c.label.includes(quote.total.toLocaleString("en-GB")));
    assert.ok(c.outcome);
    for (const [i, line] of quote.lines.entries()) {
      assert.equal(line.label, quotes[1 - index].lines[i].label);
      assert.notEqual(line.company, quotes[1 - index].lines[i].company);
      assert.ok(
        line.company &&
          line.detail &&
          Number.isInteger(line.cost) &&
          line.cost > 0,
      );
    }
    assert.deepEqual(supplierSelection(g, Array(6).fill(index)), {
      quote,
      choice: c,
    });
  }
  assert.equal(encode(g), before);
  assert.deepEqual(supplierQuotes(decode(before)), quotes);
});

test("Every custom package charges exactly the six bids selected", () => {
  const g = initial(45, true);
  const quotes = supplierQuotes(g);
  for (let mask = 0; mask < 64; mask++) {
    const picks = Array.from({ length: 6 }, (_, i) => (mask >> i) & 1);
    const { quote, choice } = supplierSelection(g, picks);
    const expected = picks.map((pick, i) => quotes[pick].lines[i]);
    assert.deepEqual(quote.lines, expected);
    assert.equal(
      quote.total,
      expected.reduce((sum, line) => sum + line.cost, 0),
    );
    assert.equal(choice.cash, quotes[0].allowance - quote.total);
  }
  for (const invalid of [
    [],
    [0, 0, 0, 0, 0, 1, 0],
    [0, 1, 0, 0, 0, 2],
    Array(6),
  ])
    assert.throws(() => supplierSelection(g, invalid), RangeError);
});

test("More floor space or longer opening raises bids, a smaller budget only changes the amount due", () => {
  const g = initial(156);
  const [base] = supplierQuotes(g);
  assert.ok(supplierQuotes({ ...g, gross: g.gross * 2 })[0].total > base.total);
  assert.ok(supplierQuotes({ ...g, days: g.days + 1 })[0].total > base.total);
  for (const budget of [0, 5000, base.allowance, base.allowance * 2]) {
    g.budgets[1] = budget;
    const [bid] = supplierQuotes(g);
    assert.equal(bid.total, base.total);
    assert.equal(bid.allowance, Math.min(budget, base.allowance));
    assert.equal(supplierBrief(g).choices[0].cash, bid.allowance - base.total);
  }
});

test("A signed supplier contract changes costs once, survives reload and sets the build crew", () => {
  for (const weeks of [52, 26]) {
    for (const buildCrew of [0, 1]) {
      const g = initial(37, true);
      sign(g);
      g.planningWeeks = weeks;
      g.week = weeks === 52 ? 31 : 21;
      const picks = [buildCrew, 1, 0, 1, 1, 0];
      const { quote, choice } = supplierSelection(g, picks);
      const { cost, cash, received, reach, bonus } = g;
      assert.equal(briefing(g)?.kind, "suppliers");
      assert.equal(rule(g, 0, [1, 2]), false);
      assert.equal(rule(g, 0, picks), true);
      assert.equal(rule(g, 0, picks), false);
      assert.equal(g.cash, cash + choice.cash);
      assert.equal(g.cost, cost - choice.cash);
      assert.equal(g.received, received);
      assert.equal(g.reach, reach + choice.visitors);
      assert.equal(g.bonus, bonus + choice.score);
      g.gross += 1000;
      const saved = decode(encode(g));
      assert.deepEqual(saved.rulings.at(-1)?.contract, quote);
      assert.deepEqual(saved.rulings.at(-1)?.picks, picks);
      saved.phase = "build";
      assert.equal(briefing(saved)?.choices[0].cash === 0, buildCrew === 1);
    }
  }
});
