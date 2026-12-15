import {
  earlyOffer,
  cashOutlook,
  collectEarly,
} from "../src/engine/cashflow.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  type Game,
  initial,
  sign,
  forecast,
  weekly,
  report,
  decode,
  encode,
  candidate,
  bookListing,
  payroll,
} from "../src/engine/game.ts";
import {
  annualPay,
  total,
  runningCosts,
  remainingCosts,
  directorPay,
} from "../src/engine/accounts.ts";
import { briefing, rule } from "../src/engine/director.ts";
import {
  incoming,
  interruptAt,
  followUp,
  partner,
} from "../src/engine/business.ts";
import { playTime, week } from "../src/engine/planning.ts";
import { nextEdition } from "../src/engine/progression.ts";
import { listed } from "../src/engine/layout.ts";
import { advanceStage } from "../src/engine/show.ts";
import { roles, types } from "../src/data/config.ts";
import { exhibitorName, sponsors } from "../src/data/people.ts";
const close = (actual: number, expected: number) =>
  assert.ok(
    Math.abs(actual - expected) < 0.01,
    actual + " should be " + expected,
  );
const reload = (g: Game) => decode(encode(g));
function booking() {
  const g = initial(1742);
  sign(g);
  g.week = 47;
  g.customPlan = true;
  g.items = [
    {
      id: -1017,
      x: 4,
      z: 6,
      k: 0,
      r: 1,
      plot: { w: 6, d: 4, rate: 400, number: 17 },
    },
  ];
  assert.ok(bookListing(g));
  return g;
}
test("All roles have salary bands. Changes to pay, office size, desk demand and start date affect the next bill", () => {
  roles.forEach((list, d) =>
    list.forEach((_, r) => {
      assert.ok(annualPay(d, r, 25) < annualPay(d, r, 95));
      assert.equal(candidate(5, d, 55, r).pay, annualPay(d, r, 55));
    }),
  );
  const g = initial();
  sign(g);
  assert.equal(annualPay(0, 1, 95), 55000);
  assert.equal(annualPay(2, 0, 35), 28000);
  const base = runningCosts(g);
  close(payroll(g), base.staff + directorPay / 52);
  close(
    base.ni,
    g.team.reduce(
      (v, s) => v + ((s.pay - 5000) * 0.15) / 52,
      ((directorPay - 5000) * 0.15) / 52,
    ),
  );
  const recruit = candidate(27, 1);
  recruit.wait = 3;
  g.team.push(recruit);
  g.team[0].off = true;
  assert.deepEqual(runningCosts(g), base);
  const after = runningCosts(g, 3);
  close(after.rent, base.rent + 95);
  close(runningCosts({ ...g, office: [0] }, 3).rent, base.rent);
  close(after.staff, base.staff + recruit.pay / 52);
  const pending = 3 * total(base) + 49 * total(after);
  close(total(remainingCosts(g)), pending);
  const fc = forecast(g);
  g.team[2].pay += 3500;
  assert.ok(forecast(g).committed > fc.committed + 3500);
  g.team[2].pay -= 3500;
  for (let i = 0; i < 4; i++) weekly(g);
  close(total(g.paidCosts), 3 * total(base) + total(after));
  close(total(g.paidCosts) + total(remainingCosts(g)), pending);
  close(g.cash, g.opening + g.received - g.cost);
  assert.deepEqual(reload(g).paidCosts, g.paidCosts);
  g.office.push(6);
  assert.notEqual(total(runningCosts(g)), total(after));
  g.phase = "results";
  close(total(nextEdition(g).paidCosts), 0);
});
test("A legacy salary keeps its negotiated raise, without changing historic cash or applying it twice", () => {
  const g = initial();
  g.team[1].pay = 34000;
  const n = decode(
    JSON.stringify(g, (k, v) =>
      ["paidCosts", "business", "face"].includes(k) ? undefined : v,
    ),
  );
  assert.equal(n.team[1].pay, annualPay(0, 1, 60) + 2000);
  assert.deepEqual(reload(n), n);
  assert.equal(n.cash, g.cash);
});
test("A withdrawal interrupts a live week and a skip at the same point, survives reload and reopens the actual plot", () => {
  let g = booking();
  const old = structuredClone(g);
  const at = interruptAt(g);
  playTime(g, at - 1);
  assert.equal(briefing(g), undefined);
  playTime(g, 4);
  assert.equal(g.clock, at);
  assert.match(briefing(g)!.detail!, /S017/);
  week(old, true);
  assert.deepEqual(old, g);
  const before = encode(g);
  week(g);
  assert.equal(encode(g), before);
  g = reload(g);
  const cash = g.cash;
  assert.ok(rule(g, 1));
  assert.ok(!rule(g, 1));
  assert.equal(g.stands.length, 0);
  assert.ok(listed(g.items[0]));
  assert.deepEqual(g.items[0], { ...old.items[0], id: -1017 });
  assert.equal(g.cash, cash - 2400);
  assert.equal(g.received, 950);
  assert.ok(bookListing(g));
  assert.equal(g.stands[0].value, 9600);
  assert.equal(g.stands[0].id, 1);
  close(g.cash, g.opening + g.received - g.cost);
});
test("Exhibitor names cover the buyer pool for each show without repeating after 160 sales", () => {
  types.forEach(({ pool }, type) => {
    const names = Array.from({ length: pool }, (_, id) =>
      exhibitorName(id, type),
    );
    assert.equal(new Set(names).size, pool);
    assert.ok(names.every((name) => name && !name.includes("undefined")));
  });
  assert.notEqual(exhibitorName(0, 0), exhibitorName(0, 3));
  assert.equal(new Set(sponsors).size, sponsors.length);
});

test("Waitlist contract replaces one stand with one discounted deposit, cancellation fees remain separate", () => {
  const g = booking();
  const original = exhibitorName(g.stands[0].id, g.type);
  assert.ok(g.feed[0].includes(original));
  week(g);
  const copy = reload(g);
  const offer = briefing(copy)!;
  assert.ok(offer.title.includes(original));
  const cash = g.cash;
  rule(g, 0);
  const buyer = exhibitorName(g.stands[0].id, g.type);
  assert.notEqual(buyer, original);
  assert.ok(offer.text.includes(buyer));
  assert.equal(g.stands.length, 1);
  assert.equal(g.stands[0].value, 8160);
  assert.equal(g.items[0].plot!.rate, 340);
  assert.equal(g.items[0].id, g.stands[0].id);
  close(g.cash, cash - 360);
  assert.equal(g.received, 950 + 2040);
  rule(copy, 2);
  assert.equal(copy.cash, cash);
  assert.equal(copy.business.fees, 2400);
  assert.ok(listed(copy.items[0]));
});
test("Credit control withholds only the balance. A plan, settlement and termination each reconcile", () => {
  const g = booking();
  g.week = 12;
  if (briefing(g)) rule(g, 0);
  const receipts = g.received;
  week(g);
  assert.equal(g.week, 11);
  assert.equal(g.received, receipts);
  assert.equal(g.business.call, "invoice");
  const settle = reload(g),
    cancel = reload(g);
  rule(settle, 1);
  assert.ok(settle.stands[0].paid);
  assert.equal(settle.stands[0].value, 9240);
  close(settle.received - receipts, 6840);
  rule(cancel, 2);
  assert.equal(cancel.business.invoice, -1);
  assert.ok(listed(cancel.items[0]));
  assert.equal(cancel.received, receipts);
  rule(g, 0);
  assert.match(followUp(g)[0], /week 8/);
  while (g.week >= 8) {
    if (briefing(g)) rule(g, 0);
    week(g);
  }
  assert.equal(g.business.invoice, -1);
  assert.ok(g.stands[0].paid);
  close(g.received, receipts + 7200);
  weekly(g);
  close(g.received, receipts + 7200);
});

test("A dismissal removes the dismissed employee and personal links, with immediate, delayed and no cover", () => {
  const g = initial();
  sign(g);
  g.week = 30;
  g.team.push({ ...candidate(1000001, 0), customName: "A real player" });
  week(g, true);
  assert.match(briefing(g)!.title, /HR has dismissed/);
  const id = g.business.target;
  assert.ok(id < 100);
  const old = g.team.find((s) => s.id === id)!;
  g.team.forEach((s) => (s.bonds[id] = 10));
  for (const choice of [0, 1, 2]) {
    const t = reload(g);
    assert.ok(rule(t, choice));
    assert.ok(t.dismissed.includes(id));
    assert.ok(!t.team.some((s) => s.id === id || s.bonds[id] !== undefined));
    assert.equal(
      t.team.length,
      choice === 2 ? g.team.length - 1 : g.team.length,
    );
    if (choice !== 2) assert.equal(t.team.at(-1)?.wait, choice === 1 ? 3 : 0);
    if (choice !== 0) close(payroll(t), payroll(g) - old.pay / 52);
    close(
      g.cash - t.cash,
      old.pay / 13 + (choice === 0 ? t.team.at(-1)!.pay * 0.1 : 0),
    );
  }
});
test("The sponsor follows you to opening afternoon, can be refunded and rewards a stage. Freight delays come back at build", () => {
  const g = booking();
  g.week = 14;
  g.regs = 2000;
  for (let i = 0; i < 3; i++) g.stands.push({ ...g.stands[0], id: i + 1 });
  incoming(g, "sponsor");
  const sponsor = partner(g);
  assert.ok(briefing(g)!.title.includes(sponsor));
  const before = g.received;
  rule(g, 0);
  const fee = g.business.sponsor;
  assert.ok(fee > 0);
  g.week = 7;
  incoming(g, "freight");
  rule(g, 1);
  g.phase = "build";
  g.day = 1;
  g.period = 1;
  assert.match(briefing(g)!.title, /freight/);
  rule(g, 0);
  assert.equal(g.business.freight, 0);
  g.phase = "open";
  g.period = 3;
  const after = reload(g);
  assert.match(briefing(after)!.title, /sponsor/);
  assert.ok(briefing(after)!.detail!.includes(sponsor));
  assert.ok(followUp(after).some((line) => line.includes(sponsor)));
  const rent = briefing(after)!.choices[0].cash;
  after.items.push({ id: -2, k: 2, x: 1, z: 1, r: 0, level: 1 });
  assert.ok(briefing(after)!.choices[0].cash > rent);
  assert.ok(rule(after, 2));
  assert.ok(!rule(after, 2));
  close(after.received, before);
  assert.equal(after.business.sponsorResult, "Fee refunded");
});
test("Busy seasons give the same decisions and accounts on fast-forward and live play", () => {
  const run = (skip: boolean) => {
    const g = initial(1758);
    sign(g);
    for (let i = 0; i < 110 && !["lost", "results"].includes(g.phase); i++) {
      if (briefing(g)) rule(g, 0);
      if (g.phase === "plan") {
        if (!skip) for (let t = 0; t < 39 && !briefing(g); t++) playTime(g, 1);
        week(g, skip);
      } else advanceStage(g);
    }
    assert.equal(g.phase, "results");
    close(g.cash, g.opening + report(g).profit);
    return g;
  };
  const one = run(true),
    two = run(false);
  assert.deepEqual(one.rulings, two.rulings);
  assert.deepEqual(one.stands, two.stands);
  close(one.cash, two.cash);
});

test("An early payment reduces the contract by the stated discount and cannot be collected twice", () => {
  const g = booking();
  const before = g.cash;
  const plan = cashOutlook(g);
  assert.equal(plan.regular, 7200);
  assert.equal(plan.next, 26);
  const offer = earlyOffer(g)!;
  assert.equal(offer.discount, 144);
  assert.equal(offer.receipt, 7056);
  assert.ok(collectEarly(g));
  close(g.cash, before + 7056);
  assert.equal(g.stands[0].value, 9456);
  assert.equal(cashOutlook(g).regular, 0);
  assert.ok(!collectEarly(reload(g)));
  g.week = 12;
  weekly(g);
  close(g.received, 9456 + 950);
  g.phase = "results";
  g.regs = 50000;
  g.bonus = 50;
  assert.equal(nextEdition(g).stands[0].value, 9600);
});
