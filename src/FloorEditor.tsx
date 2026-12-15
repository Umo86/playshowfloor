import React, { useRef, useState } from "react";
import { maxRate, type Game, type Item } from "./engine/game";
import {
  at,
  bounds,
  code,
  check,
  draft,
  fee,
  listed,
  problem,
  publish,
  remaining,
  sqm,
  type Plot,
} from "./engine/layout";
import { width } from "./engine/plan";
import { codes, catalogue } from "./data/hall";
import { firms } from "./data/people";
import { update } from "./store";
import { gb } from "./Setup";
import "./floor-editor.css";
type Drag = {
  a: Item;
  dx: number;
  dz: number;
  resize: boolean;
  startX: number;
  startY: number;
};
export function FloorEditor({
  g,
  close,
}: {
  g: Game;
  close: (published: boolean) => void;
}) {
  const [items, set] = useState(() => draft(g)),
    [history, saveHistory] = useState<Item[][]>([]);
  const [selected, select] = useState<number | null>(null);
  const [defaults, defaultsTo] = useState({ w: 3, d: 4, rate: g.price });
  const [hint, say] = useState("");
  const [ghost, preview] = useState<Item | null>(null);
  const [u, zoom] = useState(window.innerWidth < 600 ? 7 : 9);
  const drag = useRef<Drag | null>(null),
    board = useRef<HTMLDivElement>(null);
  const active = items.find((a) => a.id === selected),
    editing = active && listed(active) ? active : undefined;
  const settings = editing?.plot ?? defaults;
  const n = width(g),
    cost = fee(g, items),
    free = remaining(g, items),
    error = check(g, items);
  const serial = Math.max(
    g.nextPlot,
    ...items.map((a) => (a.plot?.number ?? 0) + 1),
  );
  const vacant = items.filter(listed);
  const newStand = (): Item => ({
    id: -1000 - serial,
    k: 0,
    r: 0,
    x: 0,
    z: 0,
    plot: { ...settings, number: serial },
  });
  function commit(next: Item[]) {
    saveHistory((h) => [...h.slice(-39), items]);
    set(next);
    say("");
  }
  function place(a: Item) {
    const why = problem(a, items, n);
    if (why) {
      say(why);
      return;
    }
    const exists = items.some((i) => i.id === a.id);
    commit(exists ? items.map((i) => (i.id === a.id ? a : i)) : [...items, a]);
    select(a.id);
  }
  function point(e: React.PointerEvent) {
    const rect = board.current!.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / u, z: (e.clientY - rect.top) / u };
  }
  function begin(
    e: React.PointerEvent,
    a: Item,
    resize = false,
    adding = false,
  ) {
    e.stopPropagation();
    if (!adding) select(a.id);
    say("");
    if (a.id >= 0) return;
    const q = point(e),
      b = bounds(a);
    drag.current = {
      a,
      dx: adding ? b.w / 2 : q.x - b.left,
      dz: adding ? b.d / 2 : q.z - b.top,
      resize,
      startX: e.clientX,
      startY: e.clientY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function position(e: React.PointerEvent, d: Drag) {
    const q = point(e),
      b = bounds(d.a);
    if (d.resize && d.a.plot) {
      const snap = (v: number) => Math.max(2, Math.min(12, Math.round(v)));
      return at(
        {
          ...d.a,
          plot: { ...d.a.plot, w: snap(q.x - b.left), d: snap(q.z - b.top) },
        },
        b.left,
        b.top,
      );
    }
    const step = d.a.plot ? 1 : 4;
    return at(
      d.a,
      Math.round((q.x - d.dx) / step) * step,
      Math.round((q.z - d.dz) / step) * step,
    );
  }
  function moved(e: React.PointerEvent, d: Drag) {
    return Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 4;
  }
  function finish(e: React.PointerEvent) {
    const d = drag.current;
    drag.current = null;
    preview(null);
    if (d && moved(e, d)) {
      place(position(e, d));
    }
  }
  function change(key: "w" | "d" | "rate", value: number) {
    const opts = { ...settings, [key]: value };
    if (!editing) {
      defaultsTo(opts);
      say("");
      return;
    }
    const { left, top } = bounds(editing);
    const a = at({ ...editing, plot: opts as Plot }, left, top);
    commit(items.map((i) => (i.id === a.id ? a : i)));
  }
  function style(a: Item) {
    const { left, top, w, d } = bounds(a);
    return { left: left * u, top: top * u, width: w * u, height: d * u };
  }
  function auto() {
    const a = newStand();
    if (problem(at(a, 4, 4), [], n)) {
      say(problem(at(a, 4, 4), [], n));
      return;
    }
    for (let top = 4; top < (n - 1) * 4; top++)
      for (let left = 4; left < (n - 1) * 4; left++) {
        const test = at(a, left, top);
        if (!problem(test, items, n)) {
          place(test);
          const parent = board.current!.parentElement!;
          parent.scrollTo({
            left: left * u - parent.clientWidth / 2,
            top: top * u - parent.clientHeight / 2,
          });
          return;
        }
      }
    say("No matching space. Try a smaller stand.");
  }
  return (
    <section
      className="floorEditor"
      onPointerMove={(e) => {
        const d = drag.current;
        if (d && moved(e, d)) preview(position(e, d));
      }}
      onPointerUp={finish}
      onPointerCancel={() => {
        drag.current = null;
        preview(null);
      }}
    >
      <div className="planTitle">
        <button onClick={() => close(false)}>Cancel</button>
        <div>
          <b>Floor plan</b>
          <small>{g.name} · Sales paused</small>
        </div>
        <button
          className="publishPlan"
          disabled={!!error}
          onClick={() => {
            update((s) => publish(s, items));
            close(true);
          }}
        >
          Publish{cost ? " · " + gb(cost) : ""}
        </button>
      </div>
      <div className="workbench">
        <div className="drawing">
          <div className="mapLegend">
            <span>
              <i />
              For sale {vacant.length}
            </span>
            <span>
              <i />
              Sold {g.stands.length}
            </span>
            <span>{free.toLocaleString("en-GB")} m² free</span>
            <button
              aria-label="Zoom out"
              onClick={() => zoom(Math.max(4, u - 2))}
            >
              −
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => zoom(Math.min(21, u + 2))}
            >
              +
            </button>
          </div>
          <div className="sheetScroll">
            <div
              ref={board}
              className="planBoard"
              style={
                {
                  width: n * 4 * u,
                  height: n * 4 * u,
                  "--m": u + "px",
                } as React.CSSProperties
              }
              onClick={(e) => {
                if (e.target !== e.currentTarget) return;
                const rect = e.currentTarget.getBoundingClientRect();
                place(
                  at(
                    newStand(),
                    Math.floor((e.clientX - rect.left) / u),
                    Math.floor((e.clientY - rect.top) / u),
                  ),
                );
              }}
            >
              {items.map((a) => {
                const label = a.plot
                  ? code(a.plot)
                  : a.id >= 0
                    ? "#" + (a.id + 1)
                    : catalogue[a.k];
                return (
                  <button
                    key={a.id}
                    className={
                      "mapPiece " +
                      (a.id >= 0 ? "booked" : a.plot ? "listed" : "facility") +
                      (a.id === selected ? " chosen" : "")
                    }
                    style={style(a)}
                    aria-label={label}
                    title={label}
                    onPointerDown={(e) => begin(e, a)}
                    onClick={(e) => {
                      e.stopPropagation();
                      select(a.id);
                    }}
                  >
                    <span>{a.id < 0 && !a.plot ? codes[a.k] : label}</span>
                    {a.plot && a.plot.d * u > 42 && a.plot.w * u >= 46 && (
                      <small>{a.plot.d * a.plot.w} m²</small>
                    )}
                    {editing === a && (
                      <i
                        className="resizeCorner"
                        aria-label="Resize stand"
                        onPointerDown={(e) => begin(e, a, true)}
                      />
                    )}
                  </button>
                );
              })}
              {ghost && (
                <div
                  className={
                    "mapGhost " + (problem(ghost, items, n) ? "invalid" : "")
                  }
                  style={style(ghost)}
                />
              )}
            </div>
          </div>
        </div>
        <div className="planInspector">
          <div className="split">
            <b>
              {active?.plot
                ? code(active.plot)
                : active && active.id >= 0
                  ? "Booked stand"
                  : active
                    ? catalogue[active.k]
                    : "New stand"}
            </b>
            <button
              disabled={!history.length}
              onClick={() => {
                set(history.at(-1)!);
                saveHistory(history.slice(0, -1));
                select(null);
                say("");
              }}
            >
              Undo
            </button>
          </div>
          {active && active.id >= 0 ? (
            <p>
              {firms[active.id % firms.length]} ·{" "}
              {g.stands.find((s) => s.id === active.id)?.size} m² ·{" "}
              {gb(g.stands.find((s) => s.id === active.id)!.value)}
              {active.plot ? " · £" + active.plot.rate + "/m²" : ""} · Locked
            </p>
          ) : active && !editing ? (
            <p>Drag this facility to move it.</p>
          ) : (
            <>
              <div className="planFields">
                {(["w", "d", "rate"] as const).map((key, i) => (
                  <label key={key}>
                    {["Width (m)", "Depth (m)", "£ per m²"][i]}
                    <input
                      type="number"
                      inputMode={i === 2 ? "decimal" : "numeric"}
                      min={i === 2 ? 0.01 : 2}
                      max={i === 2 ? undefined : 12}
                      step={i === 2 ? 0.01 : 1}
                      value={settings[key] || ""}
                      onChange={(e) => change(key, Number(e.target.value))}
                    />
                  </label>
                ))}
              </div>
              <div className="split quote">
                <b>{settings.w * settings.d} m²</b>
                <strong>
                  £
                  {(settings.w * settings.d * settings.rate).toLocaleString(
                    "en-GB",
                    { maximumFractionDigits: 2 },
                  )}
                </strong>
              </div>
            </>
          )}
          <div className="planButtons">
            <button
              className="dragNew"
              onPointerDown={(e) => begin(e, newStand(), false, true)}
              onClick={(e) => {
                if (e.detail === 0 && active) {
                  defaultsTo({
                    w: settings.w,
                    d: settings.d,
                    rate: settings.rate,
                  });
                  select(null);
                }
              }}
            >
              ＋ Drag stand
            </button>
            <button onClick={auto}>
              {editing ? "Duplicate" : "Auto-place"}
            </button>
            {editing && (
              <button
                onClick={() => {
                  commit(items.filter((a) => a !== editing));
                  select(null);
                }}
              >
                Remove
              </button>
            )}
          </div>
          {vacant.length > 1 && (
            <button
              className="rateAll"
              onClick={() =>
                commit(
                  items.map((i) =>
                    listed(i)
                      ? { ...i, plot: { ...i.plot, rate: settings.rate } }
                      : i,
                  ),
                )
              }
            >
              Apply £{settings.rate}/m² to all {vacant.length} unsold stands
            </button>
          )}
          <small
            role="status"
            className={hint || (error && vacant.length) ? "issue" : ""}
          >
            {hint ||
              error ||
              (vacant.some((a) => a.plot.rate > maxRate(g))
                ? "Buyers won’t exceed " +
                  gb(maxRate(g)) +
                  "/m². Lower the asking price to sell."
                : "Only published stands will be sold.")}
          </small>
          <p>
            Drag a stand onto a light block or tap to place its top-left corner.
            Move stands by dragging. Resize with the corner handle or enter
            metres.
          </p>
          <div className="split planTotal">
            <span>Available value</span>
            <b>{gb(vacant.reduce((v, a) => v + sqm(a) * a.plot.rate, 0))}</b>
          </div>
          <small>
            £520 per new stand · {gb(g.cash)} cash
            <br />
            Existing bookings are fixed. Dark lanes stay clear.
          </small>
        </div>
      </div>
    </section>
  );
}
