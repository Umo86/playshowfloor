import test from "node:test";
import assert from "node:assert/strict";
import * as A from "../src/sunset/sales.ts";
import * as S from "../src/sunset/simulation.ts";

function game(team = [2], seed = 5) {
  const g = S.freshCareer(false, seed);
  for (const id of team) assert.ok(S.hire(g, id));
  g.step = 6;
  g.plan = S.layout(1, 350);
  return g;
}
function lead(
  g: S.Career,
  terms: "normal" | "exclusive" | "credit" = "normal",
  discount = 0.1,
  delay = false,
) {
  const id = g.sales.next++;
  g.sales.generated++;
  g.sales.leads.push({
    id,
    firm: "West Orchard " + id,
    budget: 10000,
    min: 24,
    max: 24,
    preference: 0,
    source: "outbound",
    origin: -1,
    expires: 5,
    stand: 0,
    terms,
    discount,
    delay,
  });
}
function exception(terms: "normal" | "credit" | "exclusive" = "normal") {
  for (let seed = 1; seed < 100; seed++) {
    const g = game([2], seed);
    lead(g, terms, terms === "normal" ? 0.1 : 0);
    A.salesHour(g);
    if (g.sales.offer?.buyer.id === 1) return g;
  }
  throw Error("no qualifying offer");
}
test("100,000 like-for-like qualified offers per rep distinguish new business ability", () => {
  let seed = 123;
  for (const [id, target] of [
    [2, 0.502],
    [1, 0.282],
  ]) {
    const p = S.character(id);
    let wins = 0;
    const odds = A.conversion(p, 1, 350);
    assert.ok(Math.abs(odds - target) < 1e-7);
    for (let n = 0; n < 100000; n++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      wins += Number(seed / 4294967296 < odds);
    }
    assert.ok(Math.abs(wins / 100000 - target) < 0.02);
    assert.equal(A.conversion(p, 0, 350), 0);
    assert.equal(A.conversion(p, 1, 350, 0), 0);
    assert.ok(A.conversion(p, 0.45, 350) < odds);
    assert.ok(A.conversion(p, 1, 550) < odds);
  }
});
test("Following up a stand sets priority once without inventing buyers or money", () => {
  const g = game([1, 2]);
  const lot = g.plan[0],
    before = S.totals(g);
  assert.ok(A.requestFollowUp(g, lot.id));
  assert.ok(!A.requestFollowUp(g, lot.id));
  assert.equal(g.sales.generated, 0);
  assert.deepEqual(S.totals(g), before);
  assert.equal(g.call, "");
  const saved = JSON.stringify(g.sales);
  for (let i = 0; i < 5; i++) A.salesForecast(g);
  assert.equal(JSON.stringify(g.sales), saved);
});
test("Routine bookings are autonomous, finite, attributed, unique and repeatable", () => {
  const run = (team: number[], away = false) => {
    const g = game(team);
    g.plan[0].status = "draft";
    if (away) for (const id of team) g.staff[id].away = 72;
    for (let n = 0; n < 8; n++) {
      A.salesMarketing(g, 100);
      A.salesHour(g);
      if (g.call === "salesOffer") A.salesResolve(g, 2);
      const state = JSON.stringify(g.sales);
      A.salesHour(g);
      assert.equal(JSON.stringify(g.sales), state);
      g.hour++;
      g.elapsed++;
    }
    assert.equal(g.plan[0].status, "draft");
    assert.ok(A.validateSales(g));
    return g;
  };
  const g = run([1, 2]);
  assert.ok(S.sold(g).length > 0);
  assert.ok(g.sales.deals.every((d) => g.team.includes(d.closer)));
  assert.equal(g.sales.deals.length, S.sold(g).length);
  assert.equal(
    new Set(g.sales.deals.map((d) => d.firm)).size,
    g.sales.deals.length,
  );
  assert.deepEqual(g.sales, run([2, 1]).sales);
  assert.equal(run([]).sales.deals.length, 0);
  assert.equal(run([1, 2], true).sales.deals.length, 0);
});
test("Real 10% buyer objection goes to CEO and exact quote, fitting and deposit settle once", () => {
  const g = exception();
  assert.equal(g.call, "salesOffer");
  const before = S.totals(g);
  assert.equal(A.salesImpact(g, 0), -840);
  const copy = JSON.stringify(g);
  for (let n = 0; n < 3; n++) A.salesImpact(g, n);
  assert.equal(JSON.stringify(g), copy);
  const restored = S.parseCareer(copy);
  assert.ok(A.salesResolve(restored, 0));
  assert.ok(!A.salesResolve(restored, 0));
  assert.equal(
    Math.round((S.totals(restored).forecast - before.forecast) * 100),
    -84000,
  );
  assert.equal(restored.sales.deals[0].margin, 7040);
  assert.equal(restored.sales.deals[0].discount, 840);
  const row = restored.ledger.find((r) => r.value === 7560)!;
  assert.equal(row.paid, 2268);
  assert.equal(row.value - row.paid, 5292);
  assert.equal(S.totals(restored).balance - before.balance, 1748);
});
test("Firm price can win or lose. Released inventory has no deposit and can be sold again", () => {
  const g = exception();
  const id = g.sales.offer!.buyer.stand;
  const value = A.salesImpact(g, 1);
  const branches = new Set<number>();
  for (let seed = 1; seed <= 30; seed++) {
    const c = structuredClone(g);
    c.sales.outcome = seed;
    assert.equal(A.salesImpact(c, 1), value);
    A.salesResolve(c, 1);
    branches.add(S.sold(c).length);
  }
  assert.equal(branches.size, 2);
  A.salesResolve(g, 2);
  assert.equal(g.ledger.length, 0);
  assert.ok(S.available(g).some((s) => s.id === id));
  assert.ok(A.requestFollowUp(g, id));
});
test("Credit only starts after CEO consent. Closing balance never double counts the contract", () => {
  const g = exception("credit");
  assert.equal(g.ledger.length, 0);
  A.salesResolve(g, 0);
  const sale = g.ledger.find((r) => r.value === 8400)!;
  assert.equal(sale.paid, 0);
  g.day = g.planning;
  S.closeDay(g);
  assert.equal(sale.paid, 8400);
  assert.equal(g.ledger.filter((r) => r.value === 8400).length, 1);
});
test("Invalid saved buyer claims, duplicated holds or an edited live quote are rejected", () => {
  const g = exception();
  assert.ok(A.validateSales(g));
  const forged = structuredClone(g);
  forged.sales.offer!.price = 0;
  assert.ok(!A.validateSales(forged));
  const buyer = g.sales.offer!.buyer;
  g.sales.leads.push({ ...buyer });
  assert.ok(!A.validateSales(g));
  g.sales.leads = [];
  const s = g.plan.find((s) => s.id === buyer.stand)!;
  s.rate = 999;
  A.salesResolve(g, 0);
  assert.equal(g.ledger.length, 0);
});
test("Only real shared work can create handover credit", () => {
  const g = game([1, 2], 55);
  lead(g, "normal", 0, true);
  A.salesHour(g);
  assert.ok(g.sales.leads.some((b) => b.stand === 1 && b.origin === 1));
  const other = structuredClone(g);
  other.staff[1].away = 48;
  other.hour++;
  other.elapsed++;
  A.salesHour(other);
  assert.ok(other.sales.deals.every((d) => d.closer !== 1));
  assert.ok(!other.sales.leads.some((b) => b.id === 1));
});
test("Category exclusivity binds the team only when the CEO approves", () => {
  const g = exception("exclusive");
  assert.match(A.salesQuestion(g)![2], /Orchard/);
  for (const answer of [0, 2]) {
    const c = structuredClone(g);
    A.salesResolve(c, answer);
    lead(c, "normal", 0);
    c.sales.leads.at(-1)!.expires = 2;
    c.hour++;
    c.elapsed++;
    A.salesHour(c);
    assert.equal(
      c.sales.losses["category already committed"] || 0,
      answer === 0 ? 1 : 0,
    );
  }
});
test("Credit disputes only involve the real finder and closer of a signed stand", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const g = game([1, 2], seed);
    lead(g, "normal", 0, true);
    A.salesHour(g);
    if (g.call) A.salesResolve(g, 0);
    g.hour++;
    g.elapsed++;
    A.salesHour(g);
    const incident = g.peopleState.queue.find((r) => r.kind === "credit");
    if (!incident) continue;
    const deal = g.sales.deals.find((d) => d.stand === incident.stand)!;
    assert.equal(deal.origin, incident.worker);
    assert.equal(deal.closer, incident.other);
    assert.notEqual(deal.origin, deal.closer);
    assert.ok(deal.margin > 0);
    assert.ok(g.sales.handed >= 1);
    return;
  }
  assert.fail("No seeded handover ever reached the dispute queue");
});
test("Sick leave without cover costs the team its callback and releases the held stand", () => {
  const g = game([1]);
  lead(g, "normal", 0, true);
  g.sales.leads[0].expires = 2;
  A.salesHour(g);
  const slot = g.plan[0];
  assert.equal(slot.status, "held");
  g.staff[1].away = 72;
  for (let i = 0; i < 2; i++) {
    g.hour++;
    g.elapsed++;
    A.salesHour(g);
  }
  assert.equal(slot.status, "available");
  assert.equal(g.sales.losses["deadline missed"], 1);
  assert.equal(g.ledger.length, 0);
  assert.ok(A.validateSales(g));
});
test("A lone seller's unbudgeted power promise is raised by Operations against the actual stand", () => {
  for (let seed = 1; seed < 1000; seed++) {
    const g = game([0, 6], seed);
    lead(g, "normal", 0);
    g.sales.leads[0].expires = 1;
    A.salesHour(g);
    const incident = g.peopleState.queue.find((r) => r.kind === "promise");
    if (!incident) continue;
    const deal = g.sales.deals.find((d) => d.stand === incident.stand)!;
    assert.equal(incident.worker, 6);
    assert.equal(incident.other, deal.closer);
    assert.equal(incident.value, 1200);
    assert.ok(!g.ledger.some((r) => r.value === -1200));
    return;
  }
  assert.fail("No seeded single-rep close ever raised a power dispute");
});
test("An hour of James and Marcus mediating cannot remove an entire show's trading capacity", () => {
  const live = S.freshCareer(false, 2);
  for (const id of [0, 2, 6, 12, 18]) S.hire(live, id);
  live.step = 5;
  S.launch(live);
  S.advance(live, 0, true, 5);
  assert.ok(S.resolve(live, "ops", 0));
  S.advance(live, 0, true, 1);
  assert.equal(live.peopleState.current?.kind, "credit");
  assert.equal(live.hour, 15);
  const quote = A.salesForecast(live);
  const before = JSON.stringify(live);
  assert.ok(Math.abs(S.impact(live, 2).profit) < 0.05 * quote);
  assert.equal(JSON.stringify(live), before);
  assert.ok(S.resolve(live, live.call, 2));
  assert.ok(A.salesForecast(live) > 0.95 * quote);
  const g = game([2, 0], 2);
  g.hour = 15;
  g.elapsed = 6;
  const full = A.salesForecast(g);
  for (const id of g.team) g.peopleState.roster[id].busy = 1;
  const saved = JSON.stringify(g);
  const mediation = A.salesForecast(g);
  assert.equal(JSON.stringify(g), saved);
  assert.ok(mediation >= full * 0.95 && mediation <= full + 0.01);
  g.day = g.planning;
  const lastTwo = A.salesForecast(g);
  for (const id of g.team) g.peopleState.roster[id].busy = 0;
  const free = A.salesForecast(g);
  assert.ok(lastTwo > 0 && lastTwo < free);
  g.hour = 16;
  for (const id of g.team) g.peopleState.roster[id].busy = 1;
  assert.equal(A.salesForecast(g), 0);
});
test("Forecast uses working hours for care, calendar hours for leave and 85% for agency cover", () => {
  const g = game();
  const p = g.staff[2];
  p.levels = [80, 80, 80, 80, 20];
  g.hour = 15;
  g.elapsed = 6;
  g.day = 4;
  const full = A.salesForecast(g);
  p.pending = 0;
  const tea = A.salesForecast(g);
  assert.ok(tea > full * 0.89 && tea < full * 0.91);
  p.pending = 6;
  assert.equal(A.salesForecast(g), 0);
  p.pending = -1;
  p.away = 18;
  const overnight = A.salesForecast(g);
  assert.ok(overnight > full * 0.79 && overnight < full * 0.81);
  p.cover = true;
  const covered = A.salesForecast(g);
  assert.ok(covered > full * 0.96 && covered < full * 0.98);
  p.away = 168;
  assert.ok(Math.abs(A.salesForecast(g) - full * 0.85) < 0.02);
  p.away = 0;
  p.cover = false;
  g.peopleState.longLeave = {
    worker: 2,
    day: 1,
    hours: 72,
    reason: "Planned recovery",
  };
  assert.ok(Math.abs(A.salesForecast(g) - full * 0.2) < 0.02);
});
