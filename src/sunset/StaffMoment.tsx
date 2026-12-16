import React from "react";
import * as P from "./peopleEvents";
import { refuseTip } from "./decisions";
import * as S from "./simulation";
import { Portrait } from "./Portrait";
import type { Change } from "./Floor";

export function Impact({
  g,
  n,
  practice = false,
}: {
  g: S.Career;
  n: number;
  practice?: boolean;
}) {
  const effect = S.impact(g, n, practice);
  const delta = effect.profit;
  const signed = (x: number) => (x > 0 ? "+" : "") + x;
  const cost = effect.cash;
  return (
    <b className="impact" data-down={delta < 0}>
      {delta === 0 ? "No change" : (delta > 0 ? "+" : "") + S.money(delta)}{" "}
      <small>
        est. profit
        {cost
          ? " · Cash " + (cost > 0 ? "+" : "") + S.money(cost)
          : g.call === "incident"
            ? " · Cash £0"
            : ""}
      </small>
      {(effect.staff !== 0 || effect.exhibitors !== 0) && (
        <small>
          {[
            effect.staff ? "Team " + signed(effect.staff) : "",
            effect.exhibitors ? "Exhibitors " + signed(effect.exhibitors) : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </small>
      )}
    </b>
  );
}
export function Pulse({ p }: { p?: S.Person }) {
  if (!p) return null;
  const [energy, happy, , , stress] = p.levels;
  return (
    <div className="pulse">
      <b>{p.away ? "Away" : S.readiness(p) + "% ready"}</b>
      <span>
        Energy {energy} · Morale {happy} · Stress {stress}
      </span>
    </div>
  );
}
export function CheckIn({ g, change }: { g: S.Career; change: Change }) {
  const tip = P.checkIn(g);
  if (!tip) return null;
  const { p, action: i, line } = tip;
  const a = S.care[i];
  return (
    <aside className="checkIn" key={p.id} aria-live="polite">
      <Portrait person={p} />
      <div>
        <small>
          {p.name} · {p.away ? p.reason : S.readiness(p) + "% ready"}
        </small>
        <p>{line}</p>
        <button
          disabled={!p.away && !S.canAct(g, p.id, i)}
          onClick={() => {
            change((next) => {
              P.snooze(next, p.id);
              if (p.away) S.cover(next, p.id);
              else S.action(next, p.id, i);
            });
          }}
        >
          {p.away
            ? "Arrange cover · £180/day"
            : a[0] + (a[1] ? " · " + S.money(a[1]) : "") + " · " + a[2]}
        </button>
        <button
          className="reject"
          onClick={() => change((x) => refuseTip(x, p.id))}
        >
          Reject · Morale −4 / team −1
        </button>
      </div>
      <button
        aria-label="Later"
        onClick={() => change((a) => P.snooze(a, p.id))}
      >
        ×
      </button>
    </aside>
  );
}

export function Satisfaction({
  g,
  end = false,
}: {
  g: S.Career;
  end?: boolean;
}) {
  const score = S.satisfaction(g);
  const achieved =
    S.totals(g).profit > 0 && score.staff >= 75 && score.exhibitors >= 75;
  return (
    <div className="ratings" aria-label="Satisfaction">
      {(
        [
          ["Team", score.staff],
          ["Exhibitors", score.exhibitors],
        ] as const
      ).map(([name, value]) => (
        <div key={name} data-good={value >= 75}>
          <span>
            {name} <b>{value}%</b>
          </span>
          <progress
            value={value}
            max={100}
            aria-label={name + " satisfaction"}
          />
        </div>
      ))}
      {end && (
        <strong>
          {achieved
            ? "Balanced show! Both groups reached 75% and you made a profit."
            : score.staff < 75
              ? "Your team needs more support. Aim for 75%."
              : score.exhibitors < 75
                ? "Exhibitors need more support. Aim for 75%."
                : "Protect your margin next time."}
        </strong>
      )}
    </div>
  );
}
export function Support({ g, change }: { g: S.Career; change: Change }) {
  return (
    <details className="support">
      <summary>Improve satisfaction · aim for 75% each</summary>
      <p>
        Happier teams get more done. Satisfied exhibitors are more likely to
        return. Each package is available once per phase.
      </p>
      {(["team", "exhibitors"] as const).map((kind) => {
        const copy = structuredClone(g),
          ok = S.invest(copy, kind),
          staff = kind === "team",
          k = staff ? "staff" : "exhibitors";
        const booked = g.ledger.some(
          (r) => r.key === "care-package-" + kind + "-" + g.phase,
        );
        return (
          <button
            key={kind}
            disabled={!ok}
            onClick={() => change((a) => S.invest(a, kind))}
          >
            {staff ? "Team recovery" : "Exhibitor help desk"} ·{" "}
            {booked ? "Booked" : S.money(staff ? 250 * g.team.length : 3500)}
            {ok
              ? " · " +
                S.satisfaction(g)[k] +
                "% → " +
                S.satisfaction(copy)[k] +
                "%"
              : ""}
          </button>
        );
      })}
    </details>
  );
}
