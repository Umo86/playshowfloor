import React from "react";
import { Hall } from "./Hall";
import { gb } from "./Setup";
import { panel, update } from "./store";
import { stage, advanceStage, resolved, stages } from "./engine/show";
import { staffName, moodName, type Game } from "./engine/game";
import { liveStats } from "./engine/live";
import { departments } from "./data/config";
import { Portrait } from "./Pat";
import { ArrowRight, FolderOpen, Users } from "./Icons";
export function Rota({ g }: { g: Game }) {
  return (
    <>
      {g.team.map((s) => (
        <div className="line row" key={s.id}>
          <Portrait id={s.id} look={s.look} photo={s.face} />
          <div>
            <b>
              {staffName(s)} · {departments[s.dep]}
            </b>
            <small>
              {moodName(s)} · Energy {Math.round(s.energy)}% · Morale{" "}
              {Math.round(s.morale)}%
            </small>
          </div>
        </div>
      ))}
    </>
  );
}
function next(g: Game) {
  if (g.phase === "build")
    return g.day === 3 ? "Open the doors" : "Build-up day " + (g.day + 1);
  if (g.phase === "open")
    return g.period === 1
      ? "Afternoon"
      : g.day === g.days
        ? "Start breakdown"
        : "Event day " + (g.day + 1);
  if (g.phase === "close")
    return g.period === 1 ? "Hand over the hall" : "Back to the office";
  return g.period === 1 ? "Follow up" : "Show results";
}
export function ShowDay({ g }: { g: Game }) {
  const current = ["plan", "build", "open", "close", "post"].indexOf(g.phase);
  const ready = resolved(g),
    stats = liveStats(g);
  const crew = g.team.filter((s) => !s.wait && !s.off);
  return (
    <>
      {g.phase !== "post" && <Hall key={stage(g)} live g={g} />}
      <div className="siteStrip">
        <div className="row">
          {stages.map((name, i) => (
            <small className={i === current ? "currentStage" : ""} key={name}>
              {name}
            </small>
          ))}
        </div>
        <div className="split">
          <b>
            {stage(g)}{" "}
            <span className="onSiteSeason">
              · {g.season} {g.year}
            </span>
          </b>
          <button aria-label="Files" onClick={() => panel("Files")}>
            <FolderOpen size={18} />
          </button>
        </div>
        <small>
          {gb(g.cash)} cash ·{" "}
          {g.phase === "open"
            ? stats.inside.toLocaleString("en-GB") + " visitors so far"
            : g.stands.length + " stands"}{" "}
          · Team energy {stats.energy}%
        </small>
      </div>
      <div className="siteActions">
        <small>
          {ready
            ? g.rulings.at(-1)?.label + " · Score " + stats.score + "/100"
            : "Your team needs a decision"}
        </small>
        <div className="row">
          <button onClick={() => panel("Shift rota")}>
            <Users size={17} />
            Crew {crew.length}/{g.team.length}
          </button>
          <button onClick={() => panel("Director’s desk")}>
            {ready ? "History" : "Decide"}
          </button>
          {ready && (
            <button
              className="primary nextStage"
              onClick={() => update(advanceStage)}
            >
              {next(g)}
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
