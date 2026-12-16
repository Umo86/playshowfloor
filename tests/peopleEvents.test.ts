import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
import * as P from "../src/sunset/peopleEvents.ts";

function show(seed = 123, ids = [0, 6, 12, 18]) {
  const g = S.freshCareer(false, seed);
  ids.forEach((id) => S.hire(g, id));
  g.step = 5;
  S.launch(g);
  return g;
}
function hour(g: S.Career, working = true) {
  g.elapsed++;
  P.workHour(g, working);
}

test("Neutral opening illness varies by seed and reading the team cannot create it", () => {
  let cases = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const g = show(seed);
    const staff = S.team(g).map((p) => p.away);
    if (staff.some(Boolean)) cases++;
    const before = JSON.stringify(g.peopleState);
    for (let i = 0; i < 5; i++) {
      P.checkIn(g);
      P.peopleQuestions(g);
      P.startDay(g);
    }
    assert.equal(JSON.stringify(g.peopleState), before);
    assert.deepEqual(
      staff,
      S.team(show(seed)).map((p) => p.away),
    );
    assert.ok(staff.every((n) => [0, 24, 48, 72].includes(n)));
  }
  assert.ok(cases > 0 && cases < 30);
});

test("Rested staff stay quiet. Fatigue changes actual capacity and snooze survives reload", () => {
  const g = show(),
    p = g.staff[0];
  assert.equal(P.checkIn(g), undefined);
  const before = S.capacity(g, 0);
  for (let i = 0; i < 4; i++) hour(g);
  assert.deepEqual(p.levels, [77, 72, 80, 73, 23]);
  p.levels = [24, 49, 34, 43, 81];
  assert.ok(S.capacity(g, 0) < before * 0.5);
  assert.equal(P.checkIn(g)?.action, 6);
  P.snooze(g, p.id);
  const loaded = S.parseCareer(JSON.stringify(g));
  assert.equal(P.checkIn(loaded), undefined);
  hour(loaded);
  assert.equal(P.checkIn(loaded)?.p.id, 0);
});

test("Cover is paid once per day, stops on return and cannot duplicate a worker", () => {
  const g = show(),
    p = g.staff[6];
  p.away = 72;
  p.reason = "Sick leave";
  assert.equal(P.availability(g, p), 0);
  S.cover(g, 6);
  assert.equal(P.availability(g, p), 0.85);
  for (let i = 0; i < 75; i++) hour(g, false);
  assert.equal(p.cover, false);
  assert.equal(p.away, 0);
  assert.equal(
    g.ledger
      .filter((r) => r.key.startsWith("relief-day"))
      .reduce((sum, r) => sum + r.value, 0),
    -540,
  );
  assert.equal(S.team(g).filter((p) => P.handover(g, p) >= 0).length, 0);
});

test("A handover affects only the assigned colleague even when someone returns on that tick", () => {
  const a = show(123, [0, 1, 6, 12, 18]),
    b = structuredClone(a);
  for (const g of [a, b]) {
    g.staff[0].away = 2;
    g.staff[0].reason = "Sick leave";
    assert.equal(P.handover(g, g.staff[1]), 0);
    assert.equal(P.handover(g, g.staff[6]), -1);
  }
  b.team.reverse();
  for (const g of [a, b]) {
    hour(g);
    hour(g);
  }
  assert.deepEqual(a.staff, b.staff);
  assert.equal(a.staff[1].levels[0], 77);
  assert.equal(a.staff[6].levels[0], 78);
  assert.equal(a.peopleState.roster[1].covered, 2);
});

test("A real shared lead can prompt mediation. Only participants miss one hour and improve handover", () => {
  const g = show(123, [0, 1, 6, 12, 18]),
    stand = S.sold(g)[0].id;
  assert.ok(P.dispute(g, 0, 1, stand));
  assert.ok(!P.dispute(g, 0, 1, stand));
  assert.ok(P.nextPerson(g));
  assert.equal(g.call, "person");
  assert.equal(P.otherId(g), 1);
  const copy = S.parseCareer(JSON.stringify(g));
  const before = S.totals(copy);
  assert.ok(S.resolve(copy, "person", 2));
  assert.equal(S.totals(copy).balance, before.balance);
  assert.equal(P.availability(copy, copy.staff[0]), 0);
  assert.equal(P.availability(copy, copy.staff[1]), 0);
  assert.ok(P.availability(copy, copy.staff[6]) > 0);
  hour(copy);
  assert.ok(P.availability(copy, copy.staff[0]) > 0);
  assert.ok(P.cooperation(copy, 0, 1) > 1);
  assert.ok(!S.resolve(copy, "person", 2));
  assert.ok(!P.dispute(copy, 0, 1, stand));
  for (let i = 0; i < 15; i++) hour(copy);
  const next = S.sold(copy).find((s) => s.id !== stand)!;
  assert.ok(P.dispute(copy, 0, 1, next.id));
  assert.ok(P.nextPerson(copy));
  assert.ok(S.resolve(copy, "person", 1));
  assert.ok(P.cooperation(copy, 0, 1) < 1);
  assert.ok(copy.staff[0].trust < 0);
});

test("An extra promise charges one attributable expense and respects existing CEO decisions", () => {
  const g = show(),
    stand = S.sold(g)[0].id;
  g.call = "breakfast";
  assert.ok(P.dispute(g, 0, 6, stand, 1200));
  assert.ok(!P.nextPerson(g));
  assert.equal(g.call, "breakfast");
  g.call = "";
  assert.ok(P.nextPerson(g));
  const before = S.totals(g).balance;
  assert.ok(S.resolve(g, "person", 0));
  assert.ok(!S.resolve(g, "person", 0));
  assert.equal(S.totals(g).balance, before - 1200);
});

function counteroffer() {
  for (let seed = 1; seed < 100; seed++) {
    const g = show(seed, [2, 6, 12, 18]);
    if (g.team.some((i) => g.staff[i].away)) continue;
    for (let i = 1; i <= 3; i++) P.salesWin(g, 2, 6500, i);
    g.hour = g.peopleState.windows[0];
    g.elapsed = g.hour - 9;
    P.peopleTick(g, true);
    if (g.peopleState.current?.kind === "raise") return g;
  }
  throw Error("No eligible employee asked for a raise");
}

test("Earned pay requests use live salary and a dated promise returns exactly once", () => {
  const g = counteroffer(),
    worker = g.staff[2];
  assert.equal(worker.pay, 55000);
  const raised = structuredClone(g);
  S.resolve(raised, "person", 0);
  assert.equal(raised.staff[2].pay, 57750);
  assert.ok(!S.resolve(raised, "person", 0));
  const reward = structuredClone(g);
  const before = S.totals(reward).balance;
  S.resolve(reward, "person", 1);
  assert.equal(S.totals(reward).balance, before - 950);
  assert.equal(reward.staff[2].pay, 55000);
  S.resolve(g, "person", 2);
  P.salesWin(g, 2, 6200, 4);
  P.salesWin(g, 2, 6300, 5);
  for (let i = 0; i < 16; i++) hour(g);
  P.peopleTick(g, true);
  assert.equal(g.peopleState.current?.kind, "review");
  S.resolve(g, "person", 2);
  assert.ok(worker.trust < 0);
  assert.equal(g.peopleState.roster[2].reviewAt, -1);
});

test("Relationships, agreed reviews and leave carry across editions", () => {
  const g = counteroffer();
  S.resolve(g, "person", 2);
  g.staff[6].away = 48;
  g.staff[6].reason = "Sick leave";
  g.peopleState.relations["0-6"] = { score: 2, at: 0 };
  g.phase = 4;
  S.nextSeason(g, true);
  assert.equal(g.staff[6].away, 48);
  assert.equal(g.peopleState.roster[2].reviewAt, 16);
  assert.equal(P.cooperation(g, 0, 6), 1.08);
});

test("A broken review can lead to a real resignation only with CEO agreement", () => {
  const g = counteroffer();
  S.resolve(g, "person", 2);
  P.salesWin(g, 2, 6200, 4);
  P.salesWin(g, 2, 6300, 5);
  for (let i = 0; i < 16; i++) hour(g);
  P.peopleTick(g, true);
  assert.ok(S.resolve(g, "person", 2));
  for (let i = 0; i < 16; i++) hour(g);
  for (let seed = 0; seed < 100; seed++) {
    const copy = structuredClone(g);
    copy.peopleState.stories = seed;
    copy.peopleState.count = 0;
    P.peopleTick(copy, true);
    if (copy.peopleState.current?.kind !== "retention") continue;
    const stay = structuredClone(copy);
    assert.ok(S.resolve(stay, "person", 0));
    assert.ok(stay.team.includes(2));
    assert.equal(stay.peopleState.roster[2].missed, 0);
    assert.ok(S.resolve(copy, "person", 2));
    assert.ok(!copy.team.includes(2));
    assert.ok(!S.resolve(copy, "person", 2));
    return;
  }
  assert.fail("No retention conversations after a broken review");
});

test("Malformed two-person cases cannot load without a second real person", () => {
  const g = show(123, [0, 1, 6, 12, 18]);
  P.dispute(g, 0, 1, S.sold(g)[0].id);
  assert.ok(P.nextPerson(g));
  g.peopleState.current!.other = -1;
  assert.throws(() => S.parseCareer(JSON.stringify(g)));
});
