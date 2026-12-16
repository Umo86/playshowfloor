import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import * as E from "../src/sunset/incidents.ts";

function start(seed = 123) {
  const g = S.freshCareer(true, seed);
  for (const id of [0, 2, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  return g;
}
function build() {
  const g = start();
  const before = S.totals(g);
  assert.ok(S.expand(g));
  const after = S.totals(g);
  assert.equal(after.balance, before.balance - 7400);
  assert.equal(after.costs, before.costs + 18500 + E.zoneStaff(g));
  assert.ok(S.contract(g, [1, 1, 1, 1, 1, 1]));
  g.day = g.planning;
  S.closeDay(g);
  return g;
}
test("An empty extension releases future shifts, never rent, bookings or cash", () => {
  const g = build(),
    size = g.size,
    original = structuredClone(g.plan);
  const plot = {
    ...g.plan[0],
    x: S.dimensions(size - 1) + 4,
    y: 4,
    id: ++g.seq,
    kind: 0,
    firm: "",
    status: "available" as const,
  };
  g.plan.push(plot);
  g.standView = plot.id;
  E.reviewIncidents(g);
  assert.equal(g.incidents.active, "hall");
  const before = JSON.stringify(g);
  assert.equal(S.impact(g, 0).cash, 0);
  assert.equal(S.impact(g, 0).profit, E.zoneStaff(g));
  assert.equal(JSON.stringify(g), before);
  const lounge = S.parseCareer(before);
  assert.ok(S.resolve(lounge, "incident", 1));
  assert.equal(lounge.heat, g.heat + 5);
  assert.equal(lounge.size, size);
  assert.ok(S.resolve(g, "incident", 0));
  assert.equal(g.size, size - 1);
  assert.deepEqual(g.plan, original);
  assert.equal(g.standView, 0);
  const rent = g.ledger.find((r) => r.key === "space" + size)!;
  assert.deepEqual([rent.value, rent.paid], [-18500, -7400]);
  assert.equal(g.incidents.history[0].forecast, E.zoneStaff(g));
  assert.ok(!S.resolve(g, "incident", 0));
  assert.ok(!E.openIncident(lounge, "hall"));
  assert.deepEqual(S.parseCareer(JSON.stringify(g)).incidents, g.incidents);
});
test("Protected or already staffed extensions never offer closure", () => {
  const g = build();
  const plot = {
    ...g.plan[0],
    x: S.dimensions(g.size - 1) + 4,
    y: 4,
    id: ++g.seq,
    kind: 0,
    firm: "",
    status: "available" as const,
  };
  for (const fields of [
    { status: "held" as const },
    { firm: "Albion", status: "paid" as const },
    { kind: 4 },
  ]) {
    const a = structuredClone(g);
    a.plan.push({ ...plot, ...fields });
    assert.ok(!E.openIncident(a, "hall"));
  }
  const hosts = g.ledger.find((r) => r.key.startsWith("zone-staff-"))!;
  S.settle(g, hosts, hosts.value, "paid");
  assert.ok(!E.openIncident(g, "hall"));
});
test("Earlier careers retain their ledger and rehearsals cannot draw live incidents", () => {
  const g = build();
  const old = S.parseCareer(JSON.stringify({ ...g, incidents: undefined }));
  assert.deepEqual(old.ledger, g.ledger);
  assert.deepEqual(old.incidents, E.freshIncidents());
  old.practice = true;
  assert.ok(!E.openIncident(old, "hall"));
  assert.throws(() =>
    S.parseCareer(JSON.stringify({ ...g, call: "incident" })),
  );
});
function play(skip: boolean) {
  let g = start(2);
  assert.ok(S.expand(g));
  for (const id of [1, 5]) assert.ok(S.buy(g, id, true));
  for (let n = 0; n < 50000 && g.phase !== 4; n++) {
    if (g.call === "film") S.showtime(g);
    if (g.call) {
      if (g.call === "incident" && skip) g = S.parseCareer(JSON.stringify(g));
      assert.ok(S.resolve(g, g.call, g.call === "incident" ? 1 : 0));
    } else S.advance(g, skip ? 0 : 1, skip, skip ? 9000 : 0);
  }
  assert.equal(g.phase, 4);
  assert.ok(g.incidents.history.length >= 3);
  assert.ok(g.ledger.every((r) => r.paid === r.value));
  assert.equal(
    Math.round(100 * S.totals(g).balance),
    Math.round(100 * g.capital) +
      g.movements.reduce((sum, m) => sum + Math.round(100 * m.amount), 0),
  );
  return g;
}
test("Fast-forward and normal ticks agree through settlement, reload and next season", () => {
  const a = play(true),
    b = play(false);
  assert.deepEqual(a.incidents, b.incidents);
  assert.deepEqual(S.totals(a), S.totals(b));
  assert.equal(a.visitors, b.visitors);
  S.nextSeason(a, true);
  assert.deepEqual(a.incidents, E.freshIncidents());
});
