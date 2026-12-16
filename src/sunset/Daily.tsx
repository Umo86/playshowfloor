import React, { useEffect, useState } from "react";
import * as S from "./simulation";
import type { Change } from "./Floor";

export function DayCard({ r }: { r: S.DayReport }) {
  return (
    <section className="report3">
      <small>{r.label}</small>
      <h3>{S.money(r.net)} net today</h3>
      <div className="dailyMoney">
        <span>
          Revenue <b>{S.money(r.revenue)}</b>
        </span>
        <span>
          Spent <b>{S.money(r.spent)}</b>
        </span>
      </div>
      <p>
        Cash movement {S.money(r.cash)} · Marketing spend {S.money(r.marketing)}
      </p>
      <p>
        {r.stands} net stands · {r.registrations} new registrations · {r.visits}{" "}
        visits
      </p>
      <small>Watch out for</small>
      <p>{r.watch}</p>
    </section>
  );
}
export function CloseNotice({ g }: { g: S.Career }) {
  const latest = g.reports[0];
  const [closed, dismiss] = useState(latest?.label);
  useEffect(() => {
    if (!latest || closed === latest.label || g.call === "film") return;
    const timer = setTimeout(() => dismiss(latest.label), 20000);
    return () => clearTimeout(timer);
  }, [latest?.label, closed, g.call === "film"]);
  if (!latest || closed === latest.label || g.call === "film") return null;
  return (
    <div role="status" className="dailyPop">
      <button onClick={() => dismiss(latest.label)}>Close</button>
      <DayCard r={latest} />
    </div>
  );
}
export function Daily({ g, change }: { g: S.Career; change: Change }) {
  return (
    <>
      {!g.phase && (
        <>
          <h3>Daily marketing budget</h3>
          <p>
            Marketing runs ads every working hour. The remaining budget resets
            each morning. Reducing it stops future charges. Higher spend
            attracts more visitors.
          </p>
          <div className="sftools">
            {[0, 400, 800, 1600].map((b) => (
              <button
                key={b}
                aria-pressed={g.adBudget === b}
                onClick={() => change((a) => S.setMarketing(a, b))}
              >
                {b ? S.money(b) : "Organic only"}
              </button>
            ))}
          </div>
        </>
      )}
      <DayCard r={S.dailyReport(g, "Today so far")} />
      <p>
        Revenue includes signed contracts. Spending includes commitments and
        daily costs. Cash counts only payments received or made. Day one
        includes the venue and initial bookings.
      </p>
      {g.reports.map((r) => (
        <DayCard key={r.label} r={r} />
      ))}
    </>
  );
}
export function LiveBudget({ g, open }: { g: S.Career; open: () => void }) {
  const remaining = Math.ceil((Math.max(0, 17 - g.hour) * 150 - g.seconds) / 4);
  const report = S.dailyReport(g, "Today");
  return (
    <button className="liveBudget" onClick={open}>
      <span>
        Day report in {Math.floor(remaining / 60)}m{" "}
        {String(remaining % 60).padStart(2, "0")}s
      </span>
      <progress
        value={300 - remaining}
        max={300}
        aria-label="Progress through day"
      />
      <span>
        {S.money(report.revenue)} earned · {S.money(report.spent)} spent
      </span>
      {!g.phase && (
        <small>
          Marketing {S.money(g.adSpent)} / {S.money(g.adBudget)} · Edit →
        </small>
      )}
    </button>
  );
}
