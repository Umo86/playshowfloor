import assert from "node:assert/strict";
import test from "node:test";
import {
  decode,
  encode,
  initial,
  sign,
  settle,
  closeEarly,
  hire,
  weekly,
  money,
  revenue,
  report,
  bookListing,
  type Game,
  type Item,
} from "../src/engine/game.ts";
import { rule, briefing } from "../src/engine/director.ts";
import { advanceStage, beginSite } from "../src/engine/show.ts";
import { week } from "../src/engine/planning.ts";
import {
  startNext,
  record,
  renewals,
  nextEdition,
} from "../src/engine/progression.ts";
import {
  calendarWeeks,
  midpoint,
  totals,
  challenge,
  holidayWeek,
} from "../src/engine/calendar.ts";
import { capacity } from "../src/engine/formulas.ts";
import {
  expansion,
  expand,
  level,
  liveSales,
  income,
} from "../src/engine/tycoon.ts";
import { listed, check } from "../src/engine/layout.ts";
import { rules } from "../src/data/config.ts";

function play(g: Game) {
  for (let i = 0; i < 85 && !["lost", "results"].includes(g.phase); i++) {
    if (briefing(g)) assert.ok(rule(g, 0));
    if (g.phase === "plan") week(g, true);
    else advanceStage(g);
  }
  assert.ok(["lost", "results"].includes(g.phase));
}
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 0.01, a + " vs " + b);
test("Twenty years of Spring and Autumn shows roll forward after reload, with balanced accounts", () => {
  let g = initial();
  sign(g);
  assert.throws(() => startNext(g));
  for (let i = 0; i < 40; i++) {
    assert.equal(g.season, i % 2 ? "Autumn" : "Spring");
    assert.equal(g.year, 2027 + Math.floor(i / 2));
    assert.equal(g.week, i ? 26 : 52);
    assert.ok(calendarWeeks(g.season).includes(g.date));
    assert.equal(g.career.length, i);
    play(g);
    assert.equal(g.phase, "results");
    close(g.paidHire, hire(g));
    close(g.cash, g.opening + g.received - g.cost);
    const snap = encode(g);
    settle(g);
    assert.equal(encode(g), snap);
    const n = startNext(decode(snap));
    assert.equal(n.stands.length, renewals(g));
    assert.ok(n.stands.every((s) => !s.paid));
    close(n.cash, g.cash + n.investment - hire(n) / 4 + revenue(n) / 4);
    assert.equal(n.career.length, i + 1);
    assert.equal(n.rulings.length, 0);
    assert.deepEqual(n.career.at(-1), record(g));
    assert.equal(n.loan, false);
    assert.equal(n.clock, 0);
    if (i % 2) {
      const year = n.career.filter((s) => s.year === g.year);
      assert.equal(year.length, 2);
      assert.equal(totals(year).visitors, year[0].visitors + year[1].visitors);
      close(totals(year).net, year[0].net + year[1].net);
    }
    assert.equal(snap, encode(g));
    g = decode(encode(n));
  }
  assert.equal(g.year, 2047);
  assert.equal(totals(g.career).finished, 40);
  assert.ok(g.awards.includes("A decade on the floor"));
});
test("Sold, reopened and unsold plots, upgrades, skills and furniture survive handover", () => {
  const g = initial();
  sign(g);
  g.customPlan = true;
  g.manual = true;
  g.nextPlot = 4;
  g.wing = 25;
  const plot = (number: number, x: number): Item => ({
    id: -1000 - number,
    k: 0,
    x,
    z: 1,
    r: 0,
    plot: { number, w: 4, d: 4, rate: 273.52 + number },
  });
  g.items = [
    plot(1, 1),
    plot(2, 2),
    plot(3, 3),
    { id: -502, k: 2, r: 0, x: 1, z: 2, level: 3 },
    { id: -506, k: 6, r: 0, x: 2, z: 2, level: 2 },
  ];
  g.office = [2, 3];
  g.team[0].skill = 92;
  g.team[0].bonds[5] = 40;
  g.team[0].away = "Off sick";
  g.team[0].off = true;
  g.week = 2;
  g.regs = 60000;
  assert.ok(bookListing(g));
  assert.ok(bookListing(g));
  g.phase = "build";
  beginSite(g);
  assert.equal(g.items.filter(listed).length, 0);
  assert.equal(g.reservePlots.length, 1);
  settle(g);
  const n = startNext(decode(encode(g)), false, 39);
  assert.equal(n.date, 39);
  assert.equal(n.customPlan, true);
  assert.equal(n.wing, 25);
  assert.equal(n.items.filter(listed).length, 1);
  assert.equal(n.items.find(listed)?.plot.rate, 276.52);
  assert.equal(n.reach, 9);
  assert.equal(n.bonus, 4);
  assert.equal(level(n, 2), 3);
  assert.equal(n.team[0].skill, 92);
  assert.equal(n.team[0].bonds[5], 40);
  assert.equal(n.team[0].off, false);
  assert.equal(n.team[0].away, "");
  assert.deepEqual(n.office, [2, 3]);
  assert.equal(n.returning, 2);
  assert.equal(check(n, n.items), "");
  assert.ok(bookListing(n));
  assert.equal(new Set(n.stands.map((s) => s.id)).size, 3);
  const open = startNext(g, true);
  assert.equal(open.stands.length, 0);
  assert.equal(open.items.filter(listed).length, 3);
  assert.equal(check(open, open.items), "");
  assert.equal(open.received, 0);
  assert.ok(bookListing(open));
  close(open.stands[0].value, 274.52 * 16);
  assert.throws(() => startNext(g, false, 16));
});
test("Cancellation refunds deposits and settles credit, with transparent recovery and no phantom visitors", () => {
  const g = initial();
  sign(g);
  g.loan = true;
  g.cash += rules.loan;
  g.stands.push({ id: 0, value: 1000, paid: false, size: 12, shell: true });
  g.stands.push({ id: 1, value: 2000, paid: true, size: 12, shell: true });
  money(g, 2250);
  money(g, -550000);
  const cash = g.cash;
  closeEarly(g);
  closeEarly(g);
  settle(g);
  close(g.cash, cash - rules.loan - rules.interest - 2250);
  const n = startNext(g);
  assert.equal(n.season, "Autumn");
  assert.equal(n.career[0].finished, false);
  assert.equal(n.career[0].visitors, 0);
  assert.equal(n.stands.length, 0);
  assert.equal(n.loan, false);
  assert.ok(n.investment > 0);
  assert.ok(n.cash >= 300000);
  assert.equal(n.received, 0);
  close(n.opening, g.cash + n.investment);
  n.cash = -1000000;
  for (let i = 0; i < 4; i++) weekly(n);
  assert.equal(n.phase, "lost");
  assert.equal(startNext(n).year, 2028);
});
test("Later editions charge hire in weeks 13 and 6, grant one seasonal bonus and move deferred leave", () => {
  const g = initial();
  sign(g);
  play(g);
  const n = startNext(g);
  assert.equal(midpoint(n), 13);
  assert.equal(holidayWeek(n), 18);
  assert.equal(expansion(n).deposit, expansion(n).price * 0.25);
  assert.ok(expand(n));
  assert.ok(rule(n, 0));
  for (let i = 0; i < 8; i++) weekly(n);
  assert.equal(briefing(n)?.title, "A holiday clashes with the deadline");
  assert.ok(rule(n, 2));
  week(n);
  if (briefing(n)) rule(n, 0);
  week(n);
  assert.ok(n.team.some((s) => s.away === "On holiday"));
  while (n.week > 13) weekly(n);
  close(n.paidHire, hire(n) / 4);
  weekly(n);
  close(n.paidHire, hire(n) / 2);
  assert.equal(expansion(n).deposit, expansion(n).price * 0.5);
  assert.ok(expand(n));
  while (n.week > 0) weekly(n);
  close(n.paidHire, hire(n));
  const goal = challenge(n, 0, capacity(n.gross));
  assert.ok(goal.met);
  const r = report(n),
    paid = n.received;
  settle(n);
  settle(n);
  close(
    n.received,
    paid + r.other + (challenge(n, r.visitors, r.sqm).met ? goal.reward : 0),
  );
  assert.ok(g.seasonBonus > 0);
});
test("Existing saves without a calendar migrate and malformed history fails cleanly", () => {
  const old: Partial<Game> = initial();
  delete old.season;
  delete old.planningWeeks;
  delete old.career;
  delete old.reservePlots;
  old.date = 34;
  const g = decode(JSON.stringify(old));
  assert.equal(g.date, 16);
  assert.equal(g.season, "Spring");
  assert.equal(g.planningWeeks, 52);
  assert.deepEqual(g.career, []);
  assert.throws(() => decode(JSON.stringify({ ...g, career: [null] })));
  assert.throws(() => nextEdition(g));
});

test("A new city keeps the layout and applies its hire, with undersized halls blocked", () => {
  const g = initial();
  sign(g);
  play(g);
  const n = startNext(g, false, 39, 1);
  assert.equal(n.venue, 1);
  close(n.paidHire, hire(n) / 4);
  assert.equal(n.gross, g.gross);
  assert.equal(n.stands.length, renewals(g));
  assert.throws(() => startNext(g, false, 39, 2));
  assert.throws(() => startNext(g, false, 39, 4));
  assert.equal(g.venue, 0);
});
test("Skipping, watching the office and watching the hall resolve the same buyer slots", () => {
  const a = initial();
  sign(a);
  rule(a, 0);
  const b = decode(encode(a));
  for (let j = 0; j < 6; j++) {
    if (briefing(a)) {
      rule(a, 0);
      rule(b, 0);
    }
    liveSales(a, 6);
    liveSales(a, 19);
    liveSales(a, 32);
    week(a);
    week(b);
    assert.deepEqual(a.stands, b.stands);
    close(a.cash, b.cash);
  }
});
test("Overpriced plots stay editable without blocking sales of the rest", () => {
  const g = initial();
  sign(g);
  g.customPlan = true;
  g.items = [
    {
      k: 0,
      id: -1001,
      r: 0,
      x: 1,
      z: 1,
      plot: { number: 1, w: 4, d: 4, rate: 40000 },
    },
    {
      k: 0,
      id: -1002,
      r: 0,
      x: 2,
      z: 1,
      plot: { number: 2, w: 4, d: 4, rate: 345 },
    },
  ];
  income(g);
  weekly(g);
  assert.equal(g.stands.length, 1);
  assert.equal(g.stands[0].value, 5520);
  assert.equal(g.items.find(listed)?.plot.number, 1);
  g.items[0].plot!.rate = 320;
  income(g);
  assert.equal(g.stands.length, 2);
});
