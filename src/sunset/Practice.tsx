import React, { useState } from "react";
import * as S from "./simulation";
import { Pulse, Impact, Satisfaction } from "./StaffMoment";
import { Portrait } from "./Portrait";
import { ShowHall } from "./Floor";

export function Practice({
  source,
  exit,
  Film,
}: {
  source: S.Career;
  exit: () => void;
  Film: React.ComponentType<{ done: () => void }>;
}) {
  const [g, set] = useState(() => S.rehearsal(source));
  const i = S.practiceCalls.indexOf(g.call === "sponsor" ? "film" : g.call);
  const call = S.questions(g)[g.call],
    speaker = S.speaker(g);
  const totals = S.totals(g);
  function pick(n: number) {
    const next = structuredClone(g);
    if (S.playPractice(next, n)) set(next);
  }
  if (g.phase === 4)
    return (
      <div className="sfwrap">
        <section className="sfcard practiceEnd">
          <small>Wave Expo · Practice complete</small>
          <h1>
            {S.money(Math.abs(totals.profit))}{" "}
            {totals.profit >= 0 ? "profit" : "loss"}
          </h1>
          <Satisfaction g={g} end />
          <h2>
            {totals.profit >= 50000
              ? "Target beaten!"
              : totals.profit >= 0
                ? "You made money!"
                : "Try another deal"}
          </h2>
          <p>
            {S.money(totals.revenue)} earned − {S.money(totals.costs)} spent
          </p>
          <p>
            {S.sold(g).length} stands sold · {g.visitors.toLocaleString()}{" "}
            visitors · {g.feed[0]}
          </p>
          <p>
            {g.earned === 42000
              ? "“We loved the leads, but seeing our rival on the big screen stung.”"
              : "“The buyer introductions made the trip worth it.”"}{" "}
            — {S.sold(g)[0]?.firm}
          </p>
          <div className="sftools">
            <button onClick={() => set(S.rehearsal(source))}>Play again</button>
            <button className="sfprimary" onClick={exit}>
              {source.step === 5 ? "Back to Julie →" : "Back to career →"}
            </button>
          </div>
        </section>
      </div>
    );
  return (
    <>
      <div className="setupbar">
        <b>SHOW FLOOR</b>
        <small>
          Practice · {i + 1} / {S.practiceCalls.length}
        </small>
        <button onClick={exit}>Exit practice</button>
      </div>
      <div className="sfscene">
        {g.phase > 0 && <ShowHall g={g} />}
        <div className="sfcontext">
          <small>Goal · £50k profit and 75% satisfaction</small>
          <Satisfaction g={g} />
          <strong>{S.money(S.projection(g, true))} forecast</strong>
          <span>
            {S.sold(g).length} stands sold · {g.registrations} registered
          </span>
        </div>
        {g.call === "film" ? (
          <Film
            done={() => {
              const next = structuredClone(g);
              S.showtime(next);
              set(next);
            }}
          />
        ) : (
          <section className="meeting" key={g.call}>
            <div className="speaker">
              <Portrait person={speaker} />
              <h3>{speaker?.name || "Julie Bennett"}</h3>
              <small>
                {speaker ? S.departments[S.dept(speaker)] : "Event Director"}
              </small>
            </div>
            <div className="question">
              <small>
                {i === 0
                  ? "Start by selling your first stand"
                  : i === 6
                    ? "Your event has started"
                    : g.feed[0]}
              </small>
              <Pulse p={speaker} />
              <h2>{call[1]}</h2>
              <p>{call[2]}</p>
              {call[3].slice(0, 2).map(([title], n) => (
                <button key={title} className="answer" onClick={() => pick(n)}>
                  <span>{title}</span>
                  <Impact g={g} n={n} practice />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
