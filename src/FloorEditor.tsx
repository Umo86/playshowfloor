import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { maxRate, type Game, type Item } from "./engine/game";
import {
  at,
  bounds,
  code,
  check,
  draft,
  fee,
  fillSpace,
  listed,
  nextPlotNumber,
  problem,
  publish,
  remaining,
  sqm,
  standCost,
  type Plot,
} from "./engine/layout";
import { width } from "./engine/plan";
import { codes, catalogue } from "./data/hall";
import { exhibitorName } from "./data/people";
import { update } from "./store";
import { gb } from "./Setup";
import { ArrowLeft, Check, Plus, Undo2 } from "./Icons";
import "./floor-editor.css";

// Each 16 m bay has a 4 m aisle along its north and west edges. Draw in
// metres to keep fractional fit-to-screen scales aligned with hit testing.
const DrawingGrid = React.memo(function DrawingGrid({
  size,
  unit,
}: {
  size: number;
  unit: number;
}) {
  const bays = Array.from({ length: (size - 4) / 16 }, (_, i) => i);
  const typeSize = Math.min(2.3, 13 / unit);
  return (
    <svg
      className="planGrid"
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <defs>
        <pattern
          id="planMetre"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <rect width="4" height="4" fill="#fffaf0" />
          {unit >= 3.3 && (
            <path
              d="M1 0V4M2 0V4M3 0V4M0 1H4M0 2H4M0 3H4"
              stroke="#e5dfd0"
              strokeWidth={0.7 / unit}
            />
          )}
          <path
            d="M0 4V0H4"
            fill="none"
            stroke="#bfbbaa"
            strokeWidth={1.8 / unit}
          />
        </pattern>
        <pattern
          id="planBay"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <rect x="4" y="4" width="12" height="12" fill="url(#planMetre)" />
          <path
            d="M1.48 2H2.52M2 1.48V2.52"
            stroke="#c4cfda"
            strokeWidth={1 / unit}
          />
        </pattern>
      </defs>
      <rect width={size} height={size} fill="url(#planBay)" />
      {bays.map((i) => {
        const start = i * 16 + 4;
        return (
          <g
            key={i}
            fill="#f8f4e7"
            fontWeight="700"
            fontSize={typeSize}
            textAnchor="middle"
          >
            <text x={start + 6} y={2 + typeSize * 0.33}>
              {String(i + 1).padStart(2, "0")}
            </text>
            <text x="2" y={start + 6 + typeSize * 0.33}>
              {String.fromCharCode(65 + i)}
            </text>
            <text x={size - 2} y={start + 6 + typeSize * 0.33}>
              {String.fromCharCode(65 + i)}
            </text>
            {i > 0 && (
              <path
                d={`M${start - 2} 4V${size - 4} M4 ${start - 2}H${size - 4}`}
                stroke="#95a7bf"
                strokeOpacity=".6"
                strokeWidth={1 / unit}
                strokeDasharray="1.5 1.5"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
});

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
  const [fit, setFit] = useState(4);
  const [magnification, zoom] = useState(1);
  const u = fit * magnification;
  const drag = useRef<Drag | null>(null),
    board = useRef<HTMLDivElement>(null);
  const active = items.find((a) => a.id === selected),
    editing = active && listed(active) ? active : undefined;
  const settings = editing?.plot ?? defaults;
  const n = width(g),
    cost = fee(g, items),
    free = remaining(g, items),
    error = useMemo(() => check(g, items), [g, items]);
  const batch = useMemo(
    () => fillSpace(g, items, settings.rate),
    [g, items, settings.rate],
  );
  const metres = n * 4;
  const entry = items.find((a) => a.id < 0 && a.k === 9);
  useLayoutEffect(() => {
    const pane = board.current!.parentElement!;
    const measure = () => {
      // Offset dimensions exclude changes in scrollbar size during zoom.
      const side = Math.min(pane.offsetHeight, pane.offsetWidth);
      if (side > 0)
        setFit(
          Math.min(20, Math.max(1, (side - (side < 500 ? 12 : 34)) / metres)),
        );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [metres]);
  function changeZoom(value: number) {
    const pane = board.current!.parentElement!;
    const scale = Math.max(1, Math.min(24 / fit, value));
    const centre = (
      pos: number | undefined,
      scroll: number,
      dimension: number,
    ) =>
      pos !== undefined
        ? pos * 4 + 2
        : u * metres > dimension
          ? (scroll + dimension / 2) / u
          : metres / 2;
    const x = centre(active?.x, pane.scrollLeft, pane.clientWidth);
    const y = centre(active?.z, pane.scrollTop, pane.clientHeight);
    zoom(scale);
    requestAnimationFrame(() =>
      pane.scrollTo({
        left: x * fit * scale - pane.clientWidth / 2,
        top: y * fit * scale - pane.clientHeight / 2,
      }),
    );
  }
  const serial = nextPlotNumber(g, items);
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
  const placementError = ghost && problem(ghost, items, n);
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
        <button onClick={() => close(false)}>
          <ArrowLeft size={16} />
          Cancel
        </button>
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
          <Check size={17} /> Publish{cost ? " · " + gb(cost) : ""}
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
            <span className="facilityKey">
              <i />
              Facilities
            </span>
            <span className="freeSpace" data-over={free < 0}>
              {free.toLocaleString("en-GB")} m² free
            </span>
            <small>1 m grid · 4 m aisles</small>
            <button
              aria-label="Zoom out"
              disabled={magnification <= 1}
              onClick={() => changeZoom(magnification / 1.5)}
            >
              −
            </button>
            <button
              aria-label="Fit hall to screen"
              title="Fit hall to screen"
              onClick={() => changeZoom(1)}
            >
              Fit
            </button>
            <button
              aria-label="Zoom in"
              disabled={u >= 23.99}
              onClick={() => changeZoom(magnification * 1.5)}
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
                  width: metres * u,
                  height: metres * u,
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
              <DrawingGrid size={metres} unit={u} />
              {entry && (
                <span
                  className="entryMark"
                  aria-hidden="true"
                  style={{
                    left:
                      Math.max(11, Math.min(metres - 11, entry.x * 4 + 2)) * u,
                  }}
                >
                  ↑ Entrance
                </span>
              )}
              {items.map((a) => {
                const label = a.plot
                  ? code(a.plot)
                  : a.id >= 0
                    ? "#" + (a.id + 1)
                    : catalogue[a.k];
                const facility = a.id < 0 && !a.plot;
                const size = (a.plot?.w ?? 4) * u;
                const text = facility
                  ? codes[a.k]
                  : size >= label.length * 5 + 2
                    ? label
                    : String(a.plot?.number ?? a.id + 1);
                const font = Math.min(
                  13,
                  (size - 2) / (text.length * 0.62),
                  (a.plot?.d ?? 4) * u * 0.58,
                );
                return (
                  <button
                    key={a.id}
                    className={
                      "mapPiece " +
                      (a.id >= 0 ? "booked" : a.plot ? "listed" : "facility") +
                      (a.id === selected ? " chosen" : "")
                    }
                    style={{ ...style(a), fontSize: font }}
                    aria-label={label}
                    aria-pressed={a.id === selected}
                    title={
                      a.plot
                        ? `${label} · ${a.plot.w * a.plot.d} m² · ${gb(a.plot.rate)}/m²`
                        : label
                    }
                    onPointerDown={(e) => begin(e, a)}
                    onClick={(e) => {
                      e.stopPropagation();
                      select(a.id);
                    }}
                  >
                    <span>{text}</span>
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
                  className={"mapGhost " + (placementError ? "invalid" : "")}
                  style={style(ghost)}
                />
              )}
            </div>
          </div>
        </div>
        <div className="planInspector">
          <div className="split">
            <b
              className="selectionName"
              data-kind={
                active && active.id >= 0
                  ? "booked"
                  : active && !editing
                    ? "facility"
                    : "listed"
              }
            >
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
              <Undo2 size={14} />
              Undo
            </button>
          </div>
          {active && active.id >= 0 ? (
            <p>
              {exhibitorName(active.id, g.type)} ·{" "}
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
              <Plus size={15} /> Drag stand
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
          {batch.length > 0 &&
            (!active || editing) &&
            (!error || !vacant.length) && (
              <button
                className="fillSpace"
                aria-label="Fill space"
                aria-describedby="planBatch"
                onClick={() => {
                  commit([...items, ...batch]);
                  select(batch[0].id);
                  changeZoom(1);
                }}
              >
                Fill space
                <span id="planBatch">
                  {batch.length} {batch.length === 1 ? "stand" : "stands"} · 4 ×
                  4 m · {gb(batch.length * standCost)}
                </span>
              </button>
            )}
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
            className={
              placementError || hint || (error && vacant.length) ? "issue" : ""
            }
          >
            {placementError ||
              hint ||
              error ||
              (vacant.some((a) => a.plot.rate > maxRate(g))
                ? "Buyers won’t exceed " +
                  gb(maxRate(g)) +
                  "/m². Lower the asking price to sell."
                : "Publish to let Sales sell your stands.")}
          </small>
          <p>
            Tap a light square to place a stand. Drag to move it or pull the red
            corner to resize.
          </p>
          <div className="split planTotal">
            <span>Available value</span>
            <b>{gb(vacant.reduce((v, a) => v + sqm(a) * a.plot.rate, 0))}</b>
          </div>
          <small>
            {gb(standCost)} per new stand · {gb(g.cash)} cash
            <br />
            Existing bookings are fixed. Dark lanes stay clear.
          </small>
        </div>
      </div>
    </section>
  );
}
