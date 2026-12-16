import { zoneStaff } from "./incidents";
import React, { useRef, useState } from "react";
import { Hall } from "../Hall";
import { initial } from "../engine/game";
import {
  dimensions,
  expand,
  fits,
  kinds,
  layout,
  money,
  price,
  quoteBuyer,
  sold,
  totals,
  type Career,
  type Slot,
} from "./simulation";
export type Change = (fn: (g: Career) => unknown) => void;
export function ShowHall({ g }: { g: Career }) {
  const view = initial(42, false);
  view.customPlan = true;
  view.name = g.name;
  view.brand = [g.brand, "#45eeca"];
  view.logo = g.logo;
  view.regs = Math.max(100, g.visitors || Math.round(g.registrations * 0.57));
  view.gross = 1250;
  view.wing = dimensions(g.size) / 4 + 1;
  view.phase =
    g.phase === 1
      ? "build"
      : g.phase === 3
        ? "close"
        : g.phase === 2
          ? "open"
          : "plan";
  view.day = g.day;
  view.period = 1;
  view.low = window.innerWidth < 780;
  view.stands = sold(g).map((s) => ({
    id: s.id,
    size: s.w * s.h,
    value: s.price,
    shell: s.kind !== 1,
    paid: true,
  }));
  view.items = g.plan
    .filter((s) => s.kind >= 3 || s.firm || !g.phase)
    .map((s) => ({
      id: s.firm ? s.id : -1000 - s.id,
      x: (s.x + s.w / 2 - 2) / 4,
      z: (s.y + s.h / 2 - 2) / 4,
      k: [0, 1, 1, 2, 3, 9][s.kind],
      r: 0,
      plot: { w: s.w, d: s.h, rate: s.rate, number: s.id },
    }));
  return (
    <div className="sfhall">
      <Hall key={g.phase + "-" + g.day} g={view} live />
    </div>
  );
}
export function Floor({
  g,
  change,
  close,
}: {
  g: Career;
  change: Change;
  close: () => void;
}) {
  const [sel, select] = useState<number[]>([g.standView || g.plan[0]?.id]),
    [many, multi] = useState(false),
    [warning, warn] = useState(""),
    [zoom, Z] = useState(1),
    [view, toggle] = useState(false);
  const undo = useRef<Slot[][]>([]),
    redo = useRef<Slot[][]>([]),
    drag = useRef<{ x: number; y: number; id: number } | null>(null),
    board = useRef<HTMLDivElement>(null);
  let size = dimensions(g.size) + 4,
    s = g.plan.find((a) => a.id === sel[0]);
  function commit(plan: Slot[], history = true) {
    if (g.phase !== 0) return;
    if (plan.some((a) => !fits(a, plan, g.size))) {
      warn(
        "Keep each stand in one block, off the aisles and clear of other stands.",
      );
      return;
    }
    if (
      g.plan.some(
        (a) =>
          (a.status === "held" || a.firm) &&
          !plan.find(
            (b) => b.id === a.id && JSON.stringify(b) === JSON.stringify(a),
          ),
      )
    ) {
      warn("Held and booked stands are protected.");
      return;
    }
    if (history) {
      undo.current.push(g.plan);
      redo.current = [];
    }
    warn("");
    change((a) => {
      a.plan = structuredClone(plan);
      a.seq = Math.max(a.seq, ...plan.map((p) => p.id + 1));
    });
  }
  function update(p: Partial<Slot>) {
    commit(g.plan.map((a) => (sel.includes(a.id) ? { ...a, ...p } : a)));
  }
  function add(copy = false, kind = 0) {
    let base: Slot =
      copy && s
        ? { ...s }
        : {
            x: 4,
            y: 4,
            w: 6,
            h: 4,
            kind,
            rate: g.rate,
            id: 0,
            status: "draft",
            price: 0,
            firm: "",
            expires: 0,
          };
    let next = {
      ...base,
      id: g.seq,
      status: "draft" as const,
      firm: "",
      price: 0,
    };
    for (let y = 4; y < size; y++)
      for (let x = 4; x < size; x++) {
        next.x = x;
        next.y = y;
        if (fits(next, g.plan, g.size)) {
          commit([...g.plan, next]);
          select([next.id]);
          return;
        }
      }
    warn(
      "No free block fits that size. Try a smaller stand or lease another zone.",
    );
  }
  function handleUndo(reverse = false) {
    let from = reverse ? redo : undo,
      to = reverse ? undo : redo;
    const prev = from.current.pop();
    if (!prev) return;
    to.current.push(g.plan);
    commit(prev, false);
    select([]);
  }
  if (view)
    return (
      <>
        <button onClick={() => toggle(false)}>Back to layout</button>
        <ShowHall g={g} />
      </>
    );
  return (
    <>
      <div className="sftools">
        <button onClick={() => toggle(true)}>3D hall</button>
        {!g.phase && !g.call && (
          <button onClick={() => change((a) => (a.paused = !a.paused))}>
            {g.paused ? "Resume sales" : "Pause sales"} · {sold(g).length} sold
          </button>
        )}
        <button onClick={() => Z(Math.min(3, zoom + 0.5))}>Zoom +</button>
        <button onClick={() => Z(Math.max(1, zoom - 0.5))}>−</button>
        {!g.phase && (
          <>
            <button onClick={() => add()}>Add stand</button>
            <button onClick={() => multi(!many)} aria-pressed={many}>
              Select several
            </button>
            <button onClick={() => handleUndo()}>Undo</button>
            <button onClick={() => handleUndo(true)}>Redo</button>
            <button
              onClick={() => {
                let plan = g.plan.slice();
                for (let a of layout(g.size, g.rate)) {
                  a.id = g.seq + plan.length;
                  if (fits(a, plan, g.size)) plan.push(a);
                }
                commit(plan);
              }}
            >
              Auto-fill
            </button>
            <button
              onClick={() => {
                commit(g.plan.filter((a) => a.firm || a.status === "held"));
                select([]);
              }}
            >
              Clear unsold
            </button>
            <button
              onClick={() =>
                commit(
                  g.plan.map((a) =>
                    a.status === "draft" ? { ...a, status: "available" } : a,
                  ),
                )
              }
            >
              Publish drafts
            </button>
          </>
        )}
      </div>
      <div className="planSplit">
        <div className="planScroll">
          <div
            className="map3"
            ref={board}
            style={{
              width: zoom * 100 + "%",
              backgroundSize: 1600 / size + "% " + 1600 / size + "%",
            }}
          >
            {g.plan.map((a) => (
              <button
                key={a.id}
                className={a.kind > 2 ? "facility" : a.status}
                aria-pressed={sel.includes(a.id)}
                style={{
                  top: (a.y / size) * 100 + "%",
                  left: (a.x / size) * 100 + "%",
                  width: (a.w / size) * 100 + "%",
                  height: (a.h / size) * 100 + "%",
                }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  drag.current = { x: e.clientX, y: e.clientY, id: a.id };
                }}
                onPointerUp={(e) => {
                  const start = drag.current;
                  drag.current = null;
                  if (!start) return;
                  let unit = board.current!.clientWidth / size,
                    x = Math.round((e.clientX - start.x) / unit),
                    y = Math.round((e.clientY - start.y) / unit);
                  if (!g.phase && (x || y)) {
                    let ids = sel.includes(a.id) ? sel : [a.id];
                    select(ids);
                    commit(
                      g.plan.map((v) =>
                        ids.includes(v.id)
                          ? { ...v, x: v.x + x, y: v.y + y }
                          : v,
                      ),
                    );
                  } else
                    select(
                      many
                        ? sel.includes(a.id)
                          ? sel.filter((i) => i !== a.id)
                          : [a.id, ...sel]
                        : [a.id],
                    );
                }}
                onClick={(e) => {
                  if (!e.detail) select([a.id]);
                }}
              >
                {a.kind >= 3 ? kinds[a.kind] : "S" + a.id}
              </button>
            ))}
            <span>ENTRANCE</span>
          </div>
        </div>
        <div className="sfinspector">
          <small>Mint · booked / Pink · selected</small>
          {s && (
            <>
              <h3>
                {s.kind < 3 ? "S" + s.id + " · " + s.status : kinds[s.kind]}
              </h3>
              <p>
                {s.firm || kinds[s.kind]} · {s.w * s.h} m²{" "}
                {s.kind < 3 ? " · " + money(s.price || price(s)) : ""}
              </p>
              {!g.phase && !s.firm && s.status !== "held" && (
                <>
                  <select
                    aria-label="Stand type"
                    value={s.kind}
                    onChange={(e) => update({ kind: +e.target.value })}
                  >
                    {kinds.map((k, i) => (
                      <option key={k} value={i}>
                        {k}
                      </option>
                    ))}
                  </select>
                  <div className="attributes">
                    {(["w", "h", "x", "y", "rate"] as const).map((k, i) => (
                      <label key={s.id + k + s[k]}>
                        {["Width", "Depth", "Across", "Down", "£ per m²"][i]}
                        <input
                          type="number"
                          defaultValue={s[k]}
                          onBlur={(e) => {
                            let v = Number(e.currentTarget.value);
                            if (v !== s[k]) {
                              e.currentTarget.value = String(s[k]);
                              update({ [k]: v });
                            }
                          }}
                        />
                      </label>
                    ))}
                  </div>
                  <div className="sftools">
                    <button onClick={() => update({ w: s.h, h: s.w })}>
                      Rotate
                    </button>
                    <button onClick={() => add(true)}>Duplicate</button>
                    <button
                      onClick={() => {
                        commit(g.plan.filter((v) => !sel.includes(v.id)));
                        select([]);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  {s.status === "draft" ? (
                    <button onClick={() => update({ status: "available" })}>
                      Publish
                    </button>
                  ) : (
                    s.kind < 3 && (
                      <button
                        className="sfprimary"
                        disabled={!!g.call}
                        onClick={() => {
                          change((a) => quoteBuyer(a, s.id));
                          close();
                        }}
                      >
                        Ask Sales to follow up
                      </button>
                    )
                  )}
                </>
              )}
            </>
          )}
          {warning && <p role="alert">{warning}</p>}
          {!g.phase && g.size < 3 && (
            <>
              <p>
                Rent · £7,400 non-refundable deposit now, £11,100 at close. Two
                hosts cost {money(zoneStaff(g))} extra at close. Cover the total
                with{" "}
                {Math.ceil(
                  (18500 + zoneStaff(g)) / Math.max(1, 24 * g.rate - 520),
                )}{" "}
                typical stands.
              </p>
              <button
                disabled={totals(g).balance < 18500}
                onClick={() => change(expand)}
              >
                Lease another zone
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
