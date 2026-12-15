import React from "react";
import { briefing, rule, directorSummary } from "./engine/director";
import { type Game, staffName } from "./engine/game";
import { departments } from "./data/config";
import { update, ui, notify } from "./store";
import { Portrait } from "./Pat";
import { gb } from "./Setup";
import { ArrowRight } from "./Icons";
import type { Option } from "./data/briefings";
export function effects(a: Option) {
  const signed = (x: number) => (x > 0 ? "+" + x : String(x));
  return [
    a.cash ? (a.cash > 0 ? "+" : "−") + gb(Math.abs(a.cash)) : "No cost",
    a.sales ? "Sales chance +" + a.sales + "%" : "",
    a.visitors ? "Turnout " + signed(a.visitors) + "%" : "",
    a.mood ? "Morale " + signed(a.mood) : "",
    a.energy ? "Energy " + signed(a.energy) : "",
    a.score ? "Exhibitor score " + signed(a.score) : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
export function DirectorDesk({ g }: { g: Game }) {
  const b = briefing(g);
  const sender = g.team.find(
    (s) => s.dep === b?.department && !s.wait && !s.off,
  );
  return (
    <>
      <div className="director-meta">
        <b>{g.player} · Event Director</b>
        <small>
          {g.name} · Week {g.week} · {gb(g.cash)} cash
        </small>
      </div>
      {b ? (
        <>
          <div className="row mt-4">
            {sender && <Portrait id={sender.id} look={sender.look} />}
            <b>
              {sender ? staffName(sender) + " · " : ""}
              {departments[b.department]}
            </b>
          </div>
          <h2 className="mt-3">{b.title}</h2>
          <p>{b.text}</p>
          {b.choices.map((c, i) => (
            <button
              key={i}
              className="choice ruling"
              onClick={() => {
                update((s) => rule(s, i));
                ui({ panel: "", speed: 1 });
                notify(c.label + " · " + effects(c));
              }}
            >
              <span>
                {c.label}
                <small>{effects(c)}</small>
              </span>
              <ArrowRight size={18} />
            </button>
          ))}
          <small className="mt-3">
            Time is paused until you decide. Close this sheet to check the team
            or finances first.
          </small>
        </>
      ) : (
        <p>{directorSummary(g)}</p>
      )}
      {g.rulings.length > 0 && (
        <details open={!b}>
          <summary>Your decisions · {g.rulings.length}</summary>
          {[...g.rulings].reverse().map((r) => (
            <div className="line" key={r.week}>
              <small>
                Week {r.week} · {r.title}
              </small>
              {r.label}
            </div>
          ))}
        </details>
      )}
    </>
  );
}
