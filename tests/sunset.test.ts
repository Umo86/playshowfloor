import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";
function start() {
  const g = S.freshCareer();
  for (const id of [0, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  return g;
}
test("CEO and six candidates per department share fixed point budgets", () => {
  const g = S.freshCareer();
  assert.equal(g.ceo.pay, 0);
  assert.equal(g.staff.length, 24);
  for (const p of [g.ceo, ...g.staff]) {
    assert.ok(S.valid(p.profile));
    const next = S.transfer(p.profile, 0, 40, [1]);
    assert.ok(S.valid(next));
    assert.equal(next[1], p.profile[1]);
  }
  for (const p of g.staff) assert.equal(S.hire(g, p.id), p.id % 6 < 3);
  assert.equal(g.team.length, 12);
  assert.deepEqual(S.parseCareer(JSON.stringify(g)), g);
  g.staff[2].levels = [100, 100, 99, 1, 1];
  assert.throws(() => S.parseCareer(JSON.stringify(g)));
});
test("Mandatory meetings, sales, hourly care and the free clock", () => {
  const g = start();
  assert.equal(g.call, "corner");
  const sold = S.sold(g).length;
  S.advance(g, 0, true, 168);
  assert.equal(g.elapsed, 0);
  assert.ok(S.resolve(g, "corner", 0));
  assert.equal(S.sold(g).length, sold + 1);
  assert.ok(!S.resolve(g, "corner", 0));
  S.advance(g, 0, false, 24);
  assert.equal(g.elapsed, 0);
  const p = g.staff[0];
  p.levels[1] = 100;
  p.levels[0] = 99;
  assert.ok(S.action(g, 0, 0));
  assert.ok(!S.action(g, 0, 1));
  for (let i = 0; i < 38; i++) S.advance(g, 1, false);
  assert.equal(p.levels[0], 99);
  assert.ok(S.action(g, 0, 1));
  const stress = p.levels[4],
    focus = p.levels[2];
  for (let i = 38; i < 300; i++) {
    if (g.call) S.resolve(g, g.call, 0);
    S.advance(g, 1, false);
    if (i === 74) {
      assert.equal(p.levels[4], stress - 1);
      assert.equal(p.levels[2], focus - 1);
    }
  }
  assert.equal(g.elapsed, 24);
  assert.equal(g.day, 2);
  assert.ok(g.ledger.some((v) => v.label === "Office rent"));
  assert.ok(S.sold(g).length > sold + 1);
});
test("Pro agreements are separate from photo styling and do not double post", () => {
  const g = start();
  assert.ok(!S.buy(g, 5, false));
  assert.ok(S.buy(g, 5, true));
  assert.ok(!S.buy(g, 5, true));
  const picks = [0, 1, 2, 0, 1, 2];
  assert.ok(S.contract(g, picks));
  assert.ok(!S.contract(g, picks));
  assert.deepEqual(S.parseCareer(JSON.stringify(g)), g);
});
test("Three consecutive editions settle and roll forward through spring and autumn", () => {
  const g = start();
  for (let i = 0; i < 3; i++) {
    if (i) {
      S.nextSeason(g, true);
      S.launch(g);
    }
    assert.equal(g.spring, i % 2 === 0);
    assert.equal(g.year, 2027 + Math.floor(i / 2));
    const phases = new Set<number>();
    let film = 0;
    for (let n = 0; n < 90 && g.phase !== 4; n++) {
      phases.add(g.phase);
      if (g.call === "film") {
        S.showtime(g);
        film++;
        assert.equal(g.call, "sponsor");
      } else if (g.call) assert.ok(S.resolve(g, g.call, 0));
      else S.advance(g, 0, true, 9000);
      S.parseCareer(JSON.stringify(g));
    }
    assert.equal(phases.size, 4);
    assert.equal(film, 1);
    assert.equal(g.phase, 4);
    assert.equal(g.history.length, i + 1);
    assert.ok(g.visitors > 0);
    assert.ok(g.ledger.every((r) => r.paid === r.value));
    const t = S.totals(g);
    assert.ok(Math.abs(t.balance - (g.capital + t.profit)) < 0.005);
  }
});

test("Eight short choices complete a rehearsal without changing the real career", () => {
  const source = S.freshCareer();
  for (const id of [0, 6, 12, 18]) S.hire(source, id);
  source.step = 5;
  const saved = JSON.stringify(source);
  const results = [];
  for (let choice of [0, 1]) {
    const g = S.rehearsal(source);
    for (let key of S.practiceCalls) {
      assert.equal(g.call, key);
      if (key === "film") S.showtime(g);
      assert.ok(S.playPractice(g, choice));
    }
    assert.equal(g.phase, 4);
    assert.equal(g.elapsed, 0);
    results.push(S.totals(g).profit);
    assert.equal(JSON.stringify(source), saved);
  }
  assert.notEqual(results[0], results[1]);
  assert.ok(Math.max(...results) > 50000, JSON.stringify(results));
});

test("Worker prompts show real people, project cover costs and protect the original save", () => {
  const g = start();
  S.resolve(g, g.call, 0);
  S.nextTopic(g);
  assert.equal(g.call, "sick");
  const p = S.speaker(g)!;
  assert.equal(p.id, 6);
  assert.equal(p.away, 72);
  const before = JSON.stringify(g);
  const cover = S.forecastChoice(g, 0);
  const share = S.forecastChoice(g, 1);
  assert.notEqual(cover, share);
  assert.equal(JSON.stringify(g), before);
  S.resolve(g, g.call, 0);
  assert.equal(S.totals(g).forecast, cover);
  assert.ok(p.cover);
  while (g.elapsed < 72) {
    if (g.call) S.resolve(g, g.call, 0);
    else S.advance(g, 0, true, 1);
  }
  assert.equal(
    g.ledger
      .filter((r) => r.label === "Agency cover · " + p.name)
      .reduce((sum, r) => sum + r.value, 0),
    -540,
  );
  assert.equal(p.away, 0);
});
test("Low energy and stress reduce capacity and prompt recovery", () => {
  const g = start(),
    p = g.staff[0],
    baseline = S.capacity(g, 0);
  p.levels = [25, 45, 41, 61, 89];
  assert.ok(S.capacity(g, 0) < baseline * 0.6);
  assert.equal(S.advice(p)[0], 6);
  assert.ok(S.action(g, 0, 6));
  assert.ok(!S.action(g, 0, 0));
});

test("Satisfaction packages trade margin for happier staff and higher renewal odds", () => {
  const g = start();
  S.resolve(g, g.call, 0);
  const before = S.satisfaction(g),
    profit = S.totals(g).profit;
  assert.ok(S.invest(g, "team"));
  assert.equal(S.totals(g).profit, profit - 1000);
  assert.ok(S.satisfaction(g).staff > before.staff);
  assert.ok(!S.invest(g, "team"));
  const exhibitor = S.satisfaction(g).exhibitors;
  assert.ok(S.invest(g, "exhibitors"));
  assert.equal(S.satisfaction(g).exhibitors, exhibitor + 5);
  assert.equal(S.totals(g).profit, profit - 4500);
  assert.ok(!S.invest(g, "exhibitors"));
  S.nextTopic(g);
  const a = S.impact(g, 0),
    b = S.impact(g, 1);
  assert.ok(a.staff > b.staff);
  assert.ok(a.exhibitors > b.exhibitors);
  const clone = structuredClone(g);
  S.resolve(clone, g.call, 0);
  assert.equal(a.staff, S.satisfaction(clone).staff - S.satisfaction(g).staff);
  assert.equal(
    a.exhibitors,
    S.satisfaction(clone).exhibitors - S.satisfaction(g).exhibitors,
  );
});

test("Discounted deals reduce quote forecast, post just the deposit and can end in a loss", () => {
  const g = start();
  const before = S.totals(g);
  assert.equal(S.forecastChoice(g, 0), before.forecast - 840);
  assert.ok(S.forecastChoice(g, 2) < before.forecast);
  S.resolve(g, "corner", 0);
  assert.equal(S.totals(g).forecast, before.forecast - 840);
  assert.equal(S.totals(g).balance - before.balance, 7560 * 0.3 - 520);
  const practice = S.rehearsal(g);
  assert.equal(S.impact(practice, 0, true).profit, -840);
  const loss = S.freshCareer();
  for (const id of [0, 6, 12, 18]) S.hire(loss, id);
  loss.rate = 25;
  loss.ticket = 0;
  loss.step = 5;
  S.launch(loss);
  assert.ok(S.totals(loss).forecast < 0);
  for (let n = 0; n < 90 && loss.phase < 4; n++) {
    if (loss.call === "film") S.showtime(loss);
    else if (loss.call)
      S.resolve(loss, loss.call, loss.call === "sponsor" ? 2 : 0);
    else S.advance(loss, 0, true, 9000);
  }
  assert.equal(loss.phase, 4);
  assert.ok(S.totals(loss).profit < 0);
  S.nextSeason(loss, false);
  assert.equal(loss.step, 5);
});

test("Five active minutes deliver a daily report and marketing respects CEO spending limits", () => {
  const g = start();
  S.resolve(g, g.call, 0);
  const organic = structuredClone(g);
  S.setMarketing(organic, 0);
  for (const run of [g, organic]) {
    for (let second = 1; second <= 300; second++) {
      if (run.call) S.resolve(run, run.call, 0);
      S.advance(run, 1, false);
      if (second === 299) assert.equal(run.day, 1);
    }
    assert.equal(run.day, 2);
    assert.equal(run.hour, 9);
    assert.equal(run.reports.length, 1);
    const report = run.reports[0],
      t = S.totals(run);
    assert.equal(report.spent, t.costs);
    assert.equal(report.revenue, t.revenue);
    assert.equal(report.net, t.profit);
    assert.ok(report.watch.length > 10);
    assert.equal(run.adSpent, 0);
    assert.deepEqual(S.parseCareer(JSON.stringify(run)).reports, run.reports);
  }
  assert.equal(g.reports[0].marketing, 800);
  assert.equal(organic.reports[0].marketing, 0);
  assert.ok(g.registrations > organic.registrations);
  assert.ok(g.reports[0].spent > organic.reports[0].spent);
});
