import React, { useState } from "react";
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
  const cost = S.questions(g)[g.call][3][n][1];
  return (
    <b className="impact" data-down={delta < 0}>
      {delta === 0 ? "No change" : (delta > 0 ? "+" : "") + S.money(delta)}{" "}
      <small>est. profit{cost ? " · " + S.money(cost) + " cost" : ""}</small>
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
  const [seen, hide] = useState("");
  const p = S.team(g)
    .filter((p) => !p.cover && p.pending < 0 && !p.cool)
    .sort(
      (a, b) => (a.away ? 0 : S.readiness(a)) - (b.away ? 0 : S.readiness(b)),
    )[0];
  if (!p || g.call) return null;
  const stamp = g.elapsed + "-" + g.outcomes.length;
  if (seen === stamp) return null;
  const [i, line] = S.advice(p);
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
          disabled={!!a && a[1] > S.totals(g).balance}
          onClick={() => {
            change((next) => {
              if (p.away) S.cover(next, p.id);
              else if (S.action(next, p.id, i))
                next.feed.unshift(
                  p.name + " · " + a[0] + " booked for the next working hour.",
                );
            });
            hide(stamp);
          }}
        >
          {p.away
            ? "Arrange cover · £180/day"
            : a[0] + (a[1] ? " · " + S.money(a[1]) : "") + " · " + a[2]}
        </button>
      </div>
      <button aria-label="Later" onClick={() => hide(stamp)}>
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
