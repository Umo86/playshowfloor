import { followUp } from "./engine/business";
import { stage } from "./engine/show";
import React from "react";
import { briefing, rule, directorSummary } from "./engine/director";
import { type Game, staffName } from "./engine/game";
import { departments } from "./data/config";
import { update, ui, notify, panel } from "./store";
import { Portrait } from "./Pat";
import { gb } from "./Setup";
import { ArrowRight } from "./Icons";
import type { Option } from "./data/briefings";
export function effects(a: Option) {
  const signed = (x: number) => (x > 0 ? "+" + x : String(x));
  return [
    a.cash
      ? (a.cash > 0 ? "+" : "−") + gb(Math.abs(a.cash))
      : a.outcome
        ? "No cash today"
        : "No cost",
    a.sales ? "Sales chance +" + a.sales + "%" : "",
    a.visitors ? "Turnout " + signed(a.visitors) + "%" : "",
    a.mood ? "Morale " + signed(a.mood) : "",
    a.energy ? "Energy " + signed(a.energy) : "",
    a.outcome ?? "",
    a.score ? "Service " + signed(a.score) : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function DirectorDesk({ g }: { g: Game }) {
  const b = briefing(g);
  const describe = (c: Option) =>
    b?.kind
      ? effects({ ...c, visitors: 0, mood: 0, energy: 0, score: 0 })
      : effects(c);
  const sender =
    b?.hr !== undefined || b?.source
      ? undefined
      : g.team.find((s) => s.dep === b?.department && !s.wait && !s.off);
  return (
    <>
      <div className="director-meta">
        <b>{g.player} · Event Director</b>
        <small>
          {g.season} {g.year} · {stage(g)} · {gb(g.cash)} cash
        </small>
      </div>
      {b ? (
        <>
          <div className="row mt-4">
            {sender && (
              <Portrait id={sender.id} look={sender.look} photo={sender.face} />
            )}
            <b>
              {sender ? staffName(sender) + " · " : ""}
              {b.source ??
                (b.hr !== undefined
                  ? "Human Resources"
                  : departments[b.department])}
            </b>
          </div>
          <h2 className="mt-3">{b.title}</h2>
          {b.detail && <div className="callDetail">{b.detail}</div>}
          <p>{b.text}</p>
          {b.kind === "suppliers" && (
            <button
              className="compareBids"
              onClick={() => panel("Compare quotes")}
            >
              Compare all six services
            </button>
          )}
          {b.choices.map((c, i) => (
            <button
              key={i}
              className="choice ruling"
              onClick={() => {
                update((s) => rule(s, i));
                ui({ panel: "", speed: b.hr !== undefined ? 0 : 1 });
                if (g.phase === "plan" && g.week > 1)
                  notify(c.label + " · " + describe(c));
              }}
            >
              <i aria-hidden="true">{String.fromCharCode(65 + i)}</i>
              <span>
                {c.label}
                <small>
                  {describe(c)}
                  {b.source && c.cash !== 0 && (
                    <strong className="cashAfter">
                      Cash after · {gb(g.cash + c.cash)}
                    </strong>
                  )}
                  {g.phase === "post" && g.period === 3 && i === 2
                    ? " · Rebooking +8 pts"
                    : ""}
                </small>
              </span>
              <ArrowRight size={18} />
            </button>
          ))}
          <small className="mt-3">
            Paused for your decision. Close to review the team.
          </small>
        </>
      ) : (
        <>
          <p>{directorSummary(g)}</p>
          {followUp(g).map((t) => (
            <div className="callDetail" key={t}>
              {t}
            </div>
          ))}
        </>
      )}
      {g.rulings.length > 0 && (
        <details open={!b}>
          <summary>Your decisions · {g.rulings.length}</summary>
          {[...g.rulings].reverse().map((r) => (
            <div className="line" key={r.stage ?? r.week}>
              <small>
                {r.stage ?? "Week " + r.week} · {r.title}
              </small>
              {r.label}
              {r.outcome && <small>{r.outcome}</small>}
            </div>
          ))}
        </details>
      )}
    </>
  );
}
