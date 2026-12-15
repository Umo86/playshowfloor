import React from "react";
import { Radio, ArrowRight, Pause, Play, FolderOpen } from "./Icons";
import { cards } from "./data/cards";
import { names } from "./data/people";
import { staffName, type Game } from "./engine/game";
import {
  advanceGame,
  calls,
  decide,
  dispatch,
  liveStats,
  periods,
} from "./engine/live";
import { skip, remaining } from "./engine/time";
import { pace } from "./data/editions";
import {
  panel,
  ui,
  update,
  useGame,
  edit,
  setSpeed,
  pro,
  edition,
} from "./store";
import { gb } from "./Setup";
import { Hall } from "./Hall";
export function Decision({ g }: { g: Game }) {
  const c = cards[g.card];
  if (!c) return null;
  return (
    <div className="centre shade decision">
      <section className="paper" role="dialog" aria-label="Decision">
        <small>
          {g.phase === "plan"
            ? "INBOX · WEEK " + g.week
            : "SITE RADIO · DAY " + g.day}
        </small>
        <h1>{c.title}</h1>
        <p>{c.text}</p>
        {c.choices.map((a, i) => (
          <button
            key={i}
            className="choice"
            onClick={() => update((s) => decide(s, i))}
          >
            <div>
              {a.label}
              <small>
                {[
                  a.cash ? gb(a.cash) : "No cost",
                  a.visitors ? "Turnout " + a.visitors + "%" : "",
                  a.mood ? "Morale " + a.mood : "",
                  a.score ? "Score " + a.score : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </div>
            <ArrowRight size={18} />
          </button>
        ))}
        {g.phase !== "plan" &&
          (g.avatar.slice(9, 11).includes(1) ||
            g.team.some(
              (s) => s.traits.includes(1) && !s.busy && !s.wait && !s.off,
            )) && (
            <small>
              Calm in a crisis halves negative turnout, morale and score
              effects.
            </small>
          )}
      </section>
    </div>
  );
}
export function RadioDesk({ g }: { g: Game }) {
  return (
    <>
      {g.incidents.length === 0 ? (
        <p>All quiet. Someone check the batteries.</p>
      ) : (
        g.incidents.map((i) => (
          <div className="line" key={i}>
            <h3>{calls[i]}</h3>
            <p>
              Pick a colleague for two periods, or leave it and lose 2 score and
              1% turnout.
            </p>
            <div className="row">
              {g.team
                .filter((s) => !s.wait && !s.off && !s.busy)
                .map((s) => (
                  <button
                    key={s.id}
                    onClick={() => update((a) => dispatch(a, s.id, i))}
                  >
                    {staffName(s)} · {Math.round(s.energy)}%
                  </button>
                ))}
            </div>
          </div>
        ))
      )}
      <h3>Radio log</h3>
      {g.feed.slice(0, 6).map((m, i) => (
        <p key={i}>{m}</p>
      ))}
    </>
  );
}
export function Live({ g }: { g: Game }) {
  const { speed } = useGame(),
    s = liveStats(g);
  return (
    <>
      <Hall live g={g} />
      <header>
        <b>
          {g.phase === "build"
            ? "Build-up"
            : g.phase === "open"
              ? "Show open"
              : "Breakdown"}{" "}
          · Day {g.day}
        </b>
        <span>
          {periods[g.period]} · {remaining(g)}
        </span>
        <button
          aria-label="Pause or resume crowd"
          onClick={() => setSpeed(speed ? 0 : 1)}
        >
          {speed ? <Pause size={18} /> : <Play size={18} />}
        </button>
        {pro && (
          <button
            className={speed === pace.fast ? "active" : ""}
            onClick={() => setSpeed(speed === pace.fast ? 1 : pace.fast)}
          >
            60×
          </button>
        )}
        <button aria-label="Files" onClick={() => panel("Files")}>
          <FolderOpen size={18} />
        </button>
      </header>
      <button onClick={() => panel("Inbox")} className="readouts">
        <small>
          {s.inside.toLocaleString("en-GB")} in · Queue{" "}
          {g.phase === "open" ? s.queue : 0} min · Mood {s.score}% · Energy{" "}
          {s.energy}%
        </small>
      </button>
      <nav>
        {g.phase === "open" && g.day === g.days && (
          <select
            aria-label="Rebooking desk"
            value={g.push}
            onChange={(e) => edit({ push: +e.target.value })}
          >
            <option value={0}>No rebooking desk</option>
            <option value={1}>Gentle pitch +4%</option>
            <option value={2}>Hard sell +8% · score −5</option>
          </select>
        )}
        <button onClick={() => panel("Radio")}>
          <Radio />
          Radio · {g.incidents.length}
        </button>
        <button onClick={() => panel("Team")}>Team</button>
        {g.phase === "build" && (
          <button onClick={() => panel("Hall")}>Hall</button>
        )}
        {g.incidents.length > 0 && (
          <button
            onClick={() =>
              update((a) => {
                a.bonus -= 2 * a.incidents.length;
                a.reach -= a.incidents.length;
                a.incidents = [];
              })
            }
          >
            Leave calls · −2 each
          </button>
        )}
        {pro && (
          <>
            {!g.incidents.length && (
              <button onClick={() => update((a) => skip(a, edition, "day"))}>
                Next day
              </button>
            )}
            <button
              className="primary period"
              onClick={() => update((a) => skip(a, edition, "period"))}
            >
              {g.period < 4
                ? "Next period"
                : g.phase === "close"
                  ? "See results"
                  : "Finish day"}
              <ArrowRight />
            </button>
          </>
        )}
      </nav>
    </>
  );
}
