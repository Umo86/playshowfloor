import test from "node:test";
import assert from "node:assert/strict";
import * as S from "../src/sunset/simulation.ts";

function booked() {
  const g = S.freshCareer(false, 123);
  for (const id of [0, 6, 12, 18]) S.hire(g, id);
  g.step = 5;
  S.launch(g);
  const s = S.sold(g).at(-1)!;
  const row = g.ledger.find((r) => r.key === s.booking)!;
  assert.equal(row.value, 8400);
  assert.equal(row.paid, 2520);
  return { g, s, row };
}
test("A revised contract is collected once by booking ID, even when its displayed name changes", () => {
  const { g, s, row } = booked();
  S.ask(g, "withdrawal");
  assert.equal(g.target, s.id);
  assert.ok(S.resolve(g, "withdrawal", 2));
  assert.equal(row.value, 4200);
  assert.equal(row.paid, 2520);
  row.label = "Renamed exhibitor";
  g.day = g.planning;
  S.closeDay(g);
  assert.equal(row.paid, 4200);
  assert.deepEqual(
    g.movements.filter((m) => m.key === row.key).map((m) => m.amount),
    [2520, 1680],
  );
});
test("Refund, resale and collection of new balance stay independent", () => {
  const { g, s, row } = booked();
  S.ask(g, "withdrawal");
  S.resolve(g, "withdrawal", 0);
  assert.equal(S.resolve(g, "withdrawal", 0), false);
  assert.equal(s.status, "available");
  S.book(g, s, 0.9, 0, "Whitford Cove");
  assert.notEqual(row.key, s.booking);
  g.day = g.planning;
  S.closeDay(g);
  const amounts = (key: string) =>
    g.movements.filter((m) => m.key === key).map((m) => m.amount);
  assert.deepEqual(amounts(row.key), [2520, -2520]);
  assert.deepEqual(amounts(s.booking!), [2268, 5292]);
});
test("Automatic sales use real closing timestamps and reconcile the cash trail", () => {
  const { g } = booked();
  const atOpen = S.totals(g);
  for (let i = 0; i < 7; i++) {
    if (g.call) S.resolve(g, g.call, 0);
    S.advance(g, 0, true, 1);
  }
  assert.equal(
    g.timeline.some((t) => t.time.endsWith(":60")),
    false,
  );
  const events = g.timeline.filter((t) => t.time !== "D1 · 09:00");
  assert.ok(events.length > 5);
  assert.deepEqual(
    events.map((t) => t.time),
    events
      .map((t) => t.time)
      .sort()
      .reverse(),
  );
  for (const k of ["cash", "forecast"] as const) {
    const field = k === "cash" ? "balance" : "forecast";
    assert.equal(
      Math.round(events.reduce((v, e) => v + e[k], 0) * 100),
      Math.round((S.totals(g)[field] - atOpen[field]) * 100),
    );
  }
});
