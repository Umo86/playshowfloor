import { FloorEditor } from "./FloorEditor";
import { listed, overlaps } from "./engine/layout";
import React, { useState } from "react";
import { Hall } from "./Hall";
import { gb, area } from "./Setup";
import { useGame, update, panel, setSpeed } from "./store";
import { sold, maxRate, type Game } from "./engine/game";
import { capacity } from "./engine/formulas";
import {
  packages,
  autoSite,
  install,
  expand,
  expansion,
  level,
  goal,
  sellers,
} from "./engine/tycoon";
import { firms } from "./data/people";
import { ArrowRight, Users, Landmark } from "./Icons";
import { arrange } from "./engine/plan";
import { venues } from "./data/venues";
export function Builder({
  g,
  office,
  pending,
  advance,
}: {
  g: Game;
  office: () => void;
  pending: boolean;
  advance: () => void;
}) {
  const speed = useGame((s) => s.speed);
  const [editor, open] = useState(false);
  const [prior, remember] = useState(0);
  function launch() {
    remember(speed);
    setSpeed(0);
    open(true);
  }
  const [tool, choose] = useState(0);
  const [note, say] = useState("");
  const [preview, focus] = useState(false);
  const unsold = g.items.filter(listed);
  const full = capacity(g.gross) - sold(g) < 9;
  const waiting = tool === 0 && g.items.some((a) => a.id === -500);
  const pack = packages.find((p) => p.k === tool),
    lvl = level(g, tool);
  const extra = expansion(g),
    target = goal(g),
    team = sellers(g);
  const cap = capacity(g.gross),
    sqm = sold(g);
  const price = pack ? pack.cost * (lvl + 1) : extra.deposit;
  function select(k: number) {
    if (k === 0 && g.customPlan) {
      launch();
      return;
    }
    choose(k);
    say("");
  }
  function purchase(x?: number, z?: number) {
    if (tool === 0 && g.customPlan) {
      launch();
      return;
    }
    if (waiting) {
      say("Waiting for Sales to fill your stand.");
      return;
    }
    if (pending) {
      panel("Director’s desk");
      return;
    }
    if (g.cash < price) {
      say("Insufficient cash. Wait for more bookings.");
      return;
    }
    let ok = false;
    update((a) => {
      ok = pack
        ? lvl || x !== undefined
          ? install(a, tool, x, z)
          : autoSite(a, tool)
        : expand(a);
    });
    if (ok) {
      focus(false);
      say(
        pack
          ? tool === 0
            ? "Stand reserved for the next booking"
            : pack.name + " built · Level " + (lvl + 1)
          : "Hall extended · " + area(g, 480) + " more to sell",
      );
    } else say("Choose an empty light tile. Keep the darker aisles clear.");
  }
  function tap(x: number, z: number) {
    const a = arrange(g).find((a) => overlaps(a, { x, z, id: -1, k: 0, r: 0 }));
    if (a && listed(a)) {
      launch();
      return;
    }
    if (a?.level) {
      select(a.k);
      return;
    }
    if (a && a.id >= 0) {
      say(
        firms[a.id % firms.length] +
          " · " +
          area(g, g.stands.find((s) => s.id === a.id)!.size),
      );
      return;
    }
    if (!pack || lvl) {
      say("Choose an unbuilt package to place here.");
      return;
    }
    purchase(x, z);
  }
  const lead = [6, 15, 24, 33].slice(0, level(g, 10) + 1)[g.leads];
  const status = pending
    ? "Decision needed"
    : !speed
      ? "Sales paused"
      : !team.length
        ? "No sales staff available"
        : g.customPlan && !unsold.length
          ? "Sold out · Add stands"
          : !g.customPlan && cap - sqm < 9
            ? "Full · Expand the hall"
            : (
                  g.customPlan
                    ? unsold.every((a) => a.plot.rate > maxRate(g))
                    : g.price > maxRate(g)
                )
              ? "Lower prices to sell"
              : lead
                ? "Next buyer in " +
                  Math.ceil(Math.max(1, lead - g.clock) / speed) +
                  "s"
                : "Next sales round in " +
                  Math.ceil((40 - g.clock) / speed) +
                  "s";
  if (editor)
    return (
      <FloorEditor
        g={g}
        close={(published) => {
          open(false);
          setSpeed(pending ? 0 : published ? prior || 1 : prior);
          if (pending) panel("Director’s desk");
          say("");
        }}
      />
    );
  return (
    <>
      <button className="planLauncher" onClick={launch}>
        Floor plan
      </button>
      <Hall live g={g} place={tap} zoomed={preview} />
      <button className="mapZoom" onClick={() => focus(!preview)}>
        {preview ? "− Full hall" : "＋ Zoom in"}
      </button>
      <div className="builderTop">
        <div className="split">
          <button onClick={office}>← Office</button>
          <b className="buildWeek">
            Week {g.week}
            <small>
              {g.season} {g.year}
            </small>
          </b>
          <button onClick={() => panel("Finance")}>
            <Landmark size={15} />
            {gb(g.cash)}
          </button>
          <button
            onClick={() =>
              pending ? panel("Director’s desk") : setSpeed(speed ? 0 : 1)
            }
          >
            {speed ? "Pause" : "Play"}
          </button>
          <button
            onClick={() =>
              pending ? panel("Director’s desk") : setSpeed(speed === 4 ? 1 : 4)
            }
          >
            {speed === 4 ? "4×" : "1×"}
          </button>
        </div>
        <div className="split salesLine">
          <span>
            <Users size={15} />
            {team.length} selling
          </span>
          <b>{status}</b>
          <span>
            {g.stands.length} {g.stands.length === 1 ? "stand" : "stands"}
          </span>
        </div>
        <progress max={cap} value={sqm} />
        <div className="split">
          <small>
            {area(g, sqm)} of {area(g, cap)}
          </small>
          <small>
            {target
              ? target + " stands → " + gb(2000 * (g.growth + 1))
              : "All goals met"}
          </small>
        </div>
        <small key={g.feed[0]} className="booking">
          {g.feed[0]}
        </small>
      </div>
      <section className="buildDock">
        <div className="toolshelf">
          {packages.map((p, j) => (
            <button
              key={p.k}
              aria-pressed={tool === p.k}
              onClick={() => select(p.k)}
            >
              {j === 0 ? (
                <svg viewBox="0 0 48 36" width="42" height="32">
                  <path d="M3 24 23 15 45 24 24 35Z" fill="#96aaca" />
                  <path d="M5 24V6h30v19H5Z" fill="#fff" />
                  <path d="M5 6h30v7H5ZM16 20h22v9H16Z" fill="#50c3cd" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 48 36"
                  width="42"
                  height="32"
                  aria-hidden="true"
                >
                  <path fill="#95a9c3" d="m2 24 22-10 22 10-22 11z" />
                  <path
                    fill={["#ff9157", "#7999fb", "#e35d74", "#50b987"][j - 1]}
                    d={
                      [
                        "M10 23V9l15-6 13 6v14l-13 7z",
                        "M8 22V5h32v17l-17 7z",
                        "M10 24V12h28v12l-14 6z",
                        "M21 29v-8Q2 17 14 8Q20-6 31 6Q49 20 27 21v8z",
                      ][j - 1]
                    }
                  />
                  <path
                    d={
                      [
                        "M13 13l10 4m-10 1 10 4m4-5 8-4m-8 9 8-4",
                        "M13 10h22v8H13z",
                        "M8 12h32M15 8h18M21 26v-6h6v6",
                        "M24 15v12m0-8-5-5m5 3 6-6",
                      ][j - 1]
                    }
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.5"
                  />
                </svg>
              )}
              {p.name}
              <small>
                {level(g, p.k) ? "Lv " + level(g, p.k) : gb(p.cost)}
              </small>
            </button>
          ))}
          <button aria-pressed={!pack} onClick={() => select(-1)}>
            <strong>＋</strong>Expand
            <small>{extra.room ? gb(extra.deposit) : "Full"}</small>
          </button>
        </div>
        {tool === 0 && g.customPlan ? (
          <div className="buildDetail">
            <div>
              <b>
                {unsold.length} available · {g.stands.length} sold
              </b>
              <small>Only your published stands are for sale</small>
            </div>
            <button className="buyPack" onClick={launch}>
              Edit plan
            </button>
          </div>
        ) : (
          <div className="buildDetail">
            <div>
              <b>
                {pack
                  ? tool === 0 && full
                    ? "Expand to add stands"
                    : waiting
                      ? "Waiting for a booking"
                      : lvl === 3
                        ? "Fully upgraded"
                        : lvl
                          ? "Upgrade to level " + (lvl + 1)
                          : "Tap a light tile or auto-place"
                  : extra.room
                    ? "Add " + area(g, 1000)
                    : venues[g.venue].name + " at capacity"}
              </b>
              <small>
                {pack
                  ? pack.benefit
                  : gb(extra.price) +
                    " total hire · " +
                    area(g, 480) +
                    " to sell"}
              </small>
            </div>
            <button
              className="buyPack"
              disabled={
                (tool === 0 && full) ||
                waiting ||
                lvl === 3 ||
                (!pack && !extra.room) ||
                g.cash < price ||
                pending
              }
              onClick={() => purchase()}
            >
              {lvl === 3
                ? "Max level"
                : !pack && !extra.room
                  ? "Full"
                  : (pack ? (lvl ? "Upgrade " : "Auto-place ") : "Expand ") +
                    gb(price)}
            </button>
          </div>
        )}
        <div className="split">
          <small role="status">
            {note ||
              (g.cash < price
                ? "Need " + gb(price - g.cash) + " more"
                : "Sales continue while you build")}
          </small>
          <button onClick={advance}>
            {pending ? "Decide" : "Next week"}
            <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </>
  );
}
