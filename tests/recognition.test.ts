import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import * as P from "../src/sunset/peopleEvents.ts";

function start(ids = [0, 6, 12, 18]) {
  const g = S.freshCareer(false, 123);
  ids.forEach((id) => assert.ok(S.hire(g, id)));
  g.step = 5;
  S.launch(g);
  return g;
}
function hour(g: S.Career, work = true) {
  g.elapsed++;
  g.hour = (g.hour + 1) % 24;
  P.workHour(g, work);
}

test("A recognition voucher costs £50 immediately, even after save and restore, and delivers once", () => {
  const g = start(),
    id = 12,
    initial = S.totals(g),
    before = g.staff[id].levels.slice();
  assert.ok(S.canAct(g, id, 2));
  assert.ok(S.action(g, id, 2));
  assert.equal(S.totals(g).balance, initial.balance - 50);
  assert.equal(S.totals(g).costs, initial.costs + 50);
  assert.equal(S.totals(g).forecast, initial.forecast - 50);
  assert.equal(g.timeline[0].cash, -50);
  assert.ok(g.movements.at(-1)?.reason.includes(g.staff[id].name));
  assert.deepEqual(g.staff[id].levels, before);
  const saved = S.parseCareer(JSON.stringify(g));
  assert.ok(!S.canAct(saved, id, 2));
  assert.ok(!S.action(saved, id, 2));
  hour(saved);
  hour(saved);
  assert.equal(saved.staff[id].levels[1], before[1] + 1);
  assert.equal(saved.staff[id].levels[3], before[3] + 1);
  assert.equal(S.totals(saved).balance, initial.balance - 50);
  saved.capital -= S.totals(saved).balance - 49;
  assert.ok(!S.canAct(saved, id, 2));
  assert.ok(!S.action(saved, id, 2));
  assert.ok(S.action(saved, id, 1));
});
test("Splitting credit buys two vouchers. Mediation costs time only", () => {
  const g = start([0, 1, 6, 12, 18]);
  assert.ok(P.dispute(g, 0, 1, S.sold(g)[0].id));
  assert.ok(P.nextPerson(g));
  for (const [n, fee] of [100, 50, 0].entries()) {
    const a = structuredClone(g),
      before = S.totals(a).balance;
    assert.equal(S.impact(a, n).cash, fee ? -fee : 0);
    assert.equal(S.totals(a).balance, before);
    assert.ok(S.resolve(a, "person", n));
    assert.ok(!S.resolve(a, "person", n));
    assert.equal(S.totals(a).balance, before - fee);
  }
});
test("Unhappy colleagues only affect morale on shift, with a warning and bounded spread", () => {
  const g = start([0, 1, 6, 12, 18]);
  g.staff[0].levels[1] = 40;
  for (let n = 0; n < 3; n++) hour(g);
  assert.ok(
    g.timeline.some((t) => t.msg.includes("Morale below 55") && t.owner === 0),
  );
  const a = S.parseCareer(JSON.stringify(g));
  const before = a.staff[1].levels[1];
  hour(a, false);
  assert.equal(a.staff[1].levels[1], before);
  hour(a);
  assert.ok(a.staff[1].levels[1] < before);
  assert.ok(a.staff[1].levels[1] >= before - 2);
  assert.ok(a.timeline[0].msg.includes(a.staff[1].name));
  assert.equal(a.timeline[0].owner, 0);
  const warned = structuredClone(g);
  assert.ok(S.action(warned, 0, 1));
  hour(warned);
  assert.equal(warned.staff[1].levels[1], before);
  assert.equal(warned.peopleState.roster[0].lowHours, 0);
  const off = structuredClone(g);
  off.staff[0].away = 1;
  hour(off);
  assert.equal(off.staff[1].levels[1], before);
  const two = start([0, 1, 6, 12, 18]);
  two.staff[0].levels[1] = 25;
  two.staff[1].levels[1] = 35;
  for (let n = 0; n < 8; n++) hour(two);
  assert.ok(
    two.timeline.filter((t) => t.msg.includes("frustration")).length <= 2,
  );
});
test("Two neglected working hours after a warning bring a named correction charge. Staff support prevents it", () => {
  for (const [dept, cost] of [680, 1250, 960, 1100].entries()) {
    const g = start(),
      id = dept * 6;
    g.staff[id].levels = [25, 60, 35, 28, 72];
    g.peopleState.current = {
      id: ++g.peopleState.serial,
      kind: "strain",
      worker: id,
      other: -1,
      stand: -1,
      value: 0,
      opened: 0,
      reason: "I need help.",
    };
    g.who = id;
    g.call = "person";
    assert.ok(S.questions(g).person[3][2][0].includes(S.money(cost)));
    assert.ok(S.resolve(g, "person", 2));
    const initial = S.totals(g).balance;
    hour(g);
    const a = S.parseCareer(JSON.stringify(g));
    assert.equal(S.totals(a).balance, initial);
    hour(a);
    assert.equal(S.totals(a).balance, initial - cost);
    assert.ok(a.timeline[0].msg.includes(a.staff[id].name));
    assert.equal(a.timeline[0].cash, -cost);
    hour(a);
    assert.equal(S.totals(a).balance, initial - cost);
    assert.ok(S.action(g, id, 1));
    hour(g);
    assert.equal(S.totals(g).balance, initial);
    assert.equal(g.peopleState.roster[id].deadline, 0);
  }
});
test("Content sign-off warnings give time to arrange cover before printing", () => {
  const g = start();
  g.day = g.planning;
  g.staff[18].away = 24;
  hour(g);
  hour(g);
  assert.equal(g.hour, 11);
  assert.ok(g.timeline.some((t) => t.msg.includes("Arrange Content cover")));
  const a = S.parseCareer(JSON.stringify(g));
  S.cover(a, 18);
  for (let n = 0; n < 4; n++) {
    hour(g);
    hour(a);
  }
  assert.equal(S.totals(g).balance, S.totals(a).balance - 1450);
  assert.ok(g.ledger.some((row) => row.key === "agenda-print"));
  assert.ok(!a.ledger.some((row) => row.key === "agenda-print"));
});
test("Cancelling a session and ignoring a queue put foreseeable costs in the ledger", () => {
  for (const [key, amount] of [
    ["speaker", 750],
    ["queue", 2200],
  ] as const) {
    const g = start();
    g.call = key;
    const balance = S.totals(g).balance;
    assert.equal(S.impact(g, 2).cash, -amount);
    assert.ok(S.resolve(g, key, 2));
    assert.ok(!S.resolve(g, key, 2));
    assert.equal(S.totals(g).balance, balance - amount);
  }
});
test("Premium rooms survive the next edition, while older saves use the default office", () => {
  const g = start();
  assert.equal(S.halls.length, S.freeHalls + 3);
  g.hall = S.halls.length - 1;
  g.theme = 2;
  g.phase = 4;
  S.nextSeason(g, true);
  const a = S.parseCareer(JSON.stringify(g));
  assert.equal(a.theme, 2);
  assert.equal(a.hall, S.halls.length - 1);
  assert.ok(Number.isFinite(S.lease(a)));
  const old = JSON.parse(JSON.stringify(a));
  delete old.theme;
  delete old.peopleState.lastSpread;
  for (const m of old.peopleState.roster) {
    delete m.lowHours;
    delete m.affectedAt;
    delete m.deadline;
  }
  assert.equal(S.parseCareer(JSON.stringify(old)).theme, 0);
  old.hall = S.halls.length;
  assert.throws(() => S.parseCareer(JSON.stringify(old)));
});
