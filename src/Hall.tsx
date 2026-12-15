import React, { useMemo, useState, useRef, useEffect } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Undo2, Redo2, RotateCw, Copy, Trash2, X } from "./Icons";
import { catalogue, codes, prices, status, tones } from "./data/hall";
import { firms, personalities } from "./data/people";
import {
  arrange,
  width,
  issues,
  heat,
  key,
  condition,
  planCost,
} from "./engine/plan";
import { type Game, type Item, money } from "./engine/game";
import { Crowd } from "./Crowd";
import { kit } from "./models";
import { webgl } from "./World";
import { ui, update, notify } from "./store";
import { Mark } from "./Brand";
import { gb, area, ink } from "./Setup";
function Controls({ n }: { n: number }) {
  const { camera, gl, size } = useThree();
  useEffect(() => {
    const c = camera as T.OrthographicCamera;
    c.position.set(n * 0.57, n * 1.24, n);
    c.zoom = Math.min(size.width, size.height * 0.86) / (n * 1.48);
    c.updateProjectionMatrix();
    const o = new OrbitControls(c, gl.domElement);
    o.maxPolarAngle = 1.45;
    o.minZoom = c.zoom * 0.5;
    o.maxZoom = c.zoom * 6;
    o.listenToKeyEvents(window);
    o.update();
    function keys(e: KeyboardEvent) {
      if (e.key === "+" || e.key === "-") {
        c.zoom *= e.key === "+" ? 1.15 : 0.87;
        c.updateProjectionMatrix();
      }
      if (["q", "e"].includes(e.key)) {
        c.position
          .sub(o.target)
          .applyAxisAngle(new T.Vector3(0, 1, 0), e.key === "q" ? 0.15 : -0.15)
          .add(o.target);
        o.update();
      }
    }
    window.addEventListener("keydown", keys);
    return () => {
      o.stopListenToKeyEvents();
      o.dispose();
      window.removeEventListener("keydown", keys);
    };
  }, [camera, n, size, gl]);
  return null;
}
function Board({ g, a }: { g: Game; a: Item }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 160;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = g.brand[0];
    ctx.fillRect(0, 0, 768, 160);
    ctx.fillStyle = ink(g.brand[0]);
    ctx.font = "bold 78px Arial";
    ctx.fillText(g.name, 162, 108, 590);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const im = new Image();
    im.onload = () => {
      ctx.drawImage(im, 8, 8, 144, 144);
      t.needsUpdate = true;
    };
    im.src = g.logo;
    return t;
  }, [g.logo, g.name, g.brand.join()]);
  return (
    <mesh
      position={[a.x, a.k === 9 ? 1.2 : 0.69, a.z + 0.04]}
      scale={a.k === 9 ? 1 : 0.44}
    >
      <planeGeometry args={[2.72, 0.57]} />
      <meshBasicMaterial side={T.DoubleSide} map={tex} />
    </mesh>
  );
}
function build(g: Game, items: Item[], hot: boolean, sel: number) {
  const n = width(g),
    { block: b, box, plant, cyl, build } = kit(),
    bad = issues(items, n),
    c = (n - 1) / 2;
  b(c, -0.125, c, n + 0.1, 0.2, n + 0.1, "#768783");
  b(c, 0.37, -0.55, n, 0.9, 0.12, "#e7e8d9");
  b(-0.55, 0.38, c, 0.12, 0.9, n, "#e7e8d9");
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const k = i % 4 === 0 || j % 4 === 0;
      b(
        i,
        -0.025,
        j,
        0.978,
        0.04,
        0.978,
        hot
          ? new T.Color()
              .setHSL(0.58 * (1 - heat(items, i, j)), 0.75, 0.63)
              .getStyle()
          : k
            ? "#708c92"
            : (i + j) % 2
              ? "#cad3cf"
              : "#dce0d7",
      );
    }
    if (i % 4 === 0) {
      b(i, 0.035, -0.29, 0.9, 0.025, 0.14, "#f8c853");
      b(-0.29, 0.035, i, 0.14, 0.025, 0.9, "#f8c853");
      b(i, 0.55, -0.47, 0.69, 0.34, 0.09, "#208859");
    }
  }
  for (const a of items) {
    const { x, z, k, r } = a,
      angle = (r * Math.PI) / 2,
      s = Math.sin(angle),
      co = Math.cos(angle),
      tone = bad.has(a.id)
        ? "#ed3b25"
        : a.id === sel
          ? "#ffc529"
          : k < 2
            ? tones[condition(g, a, items)]
            : g.brand[0];
    function part(
      dx: number,
      y: number,
      dz: number,
      w: number,
      h: number,
      d: number,
      col: string,
    ) {
      b(x + dx * co + dz * s, y, z + dz * co - dx * s, w, h, d, col, angle);
    }
    part(0, 0.024, 0, 0.95, 0.05, 0.95, tone);
    if (k < 2) {
      const brand = ["#fa8856", "#217786", "#efbe41", "#db5142", "#4d80b1"][
        Math.abs(a.id) % 5
      ];
      part(0, 0.34, -0.39, 0.89, 0.61, 0.06, "#fffcf1");
      part(0, 0.48, -0.346, 0.67, 0.22, 0.035, brand);
      if (k === 0) part(-0.42, 0.34, 0, 0.05, 0.61, 0.85, "#fdf5e9");
      else {
        part(0.34, 0.41, -0.27, 0.13, 0.78, 0.12, brand);
        part(-0.34, 0.41, -0.27, 0.13, 0.78, 0.12, brand);
      }
      part(0, 0.72, -0.39, 0.96, 0.17, 0.1, tone);
      part(-0.14, 0.18, 0.17, 0.47, 0.26, 0.23, "#fff6dc");
      part(-0.14, 0.32, 0.17, 0.5, 0.044, 0.25, brand);
      cyl(x + 0.21, 0.17, z + 0.13, 0.16, 0.24, 0.16, "#374e52");
    } else if (k === 6) plant(x, 0.03, z, 0.65);
    else if (k === 9) {
      for (const d of [-1.22, 1.22])
        part(d, 0.62, 0, 0.11, 1.21, 0.11, g.brand[1]);
    } else if (k === 2) {
      part(0, 0.47, -0.38, 0.99, 0.84, 0.1, "#203e45");
      part(0, 0.51, -0.31, 0.86, 0.53, 0.04, "#fbf1ca");
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          part((i - 1) * 0.29, 0.17, j * 0.32, 0.24, 0.22, 0.21, g.brand[1]);
    } else if (k === 3) {
      cyl(x, 0.38, z, 0.1, 0.72, 0.1, "#fff");
      cyl(x, 0.85, z, 0.96, 0.14, 0.96, "#e67048");
      part(0, 0.18, 0, 0.78, 0.29, 0.56, "#ffe4a3");
    } else if (k !== 8) {
      part(0, 0.22, 0, 0.8, 0.36, 0.46, g.brand[1]);
      part(0, 0.43, 0, 0.9, 0.07, 0.54, "#fffbed");
      if (k > 9) part(0, 0.48, -0.32, 0.89, 0.86, 0.12, tone);
    }
  }
  return build();
}
type HallProps = { g: Game; live?: boolean };
export function Hall({ g, live = false }: HallProps) {
  const n = width(g),
    base = useMemo(() => {
      const all = arrange(g);
      if (!live) return all;
      const fraction =
        g.phase === "build"
          ? g.day / 3
          : g.phase === "close" && g.period === 3
            ? 0.2
            : 1;
      const limit = Math.ceil(g.stands.length * fraction);
      let count = 0;
      return all.filter((a) => a.id < 0 || count++ < limit);
    }, [g.items, g.stands, g.gross, live, g.phase, g.day, g.period]),
    [items, set] = useState(base),
    [undo, U] = useState<Item[][]>([]),
    [redo, R] = useState<Item[][]>([]),
    [flat, F] = useState(!webgl),
    [hot, H] = useState(false),
    [sel, S] = useState(-99999),
    [tool, K] = useState(-1);
  const current = live ? base : items,
    chosen = current.find((a) => a.id === sel),
    bad = issues(current, n),
    map = new Map(current.map((a) => [key(a.x, a.z), a])),
    stand = g.stands.find((a) => a.id === sel),
    off = (n - 1) / 2;
  const model = useMemo(
    () => (flat ? null : build(g, current, hot, sel)),
    [current, sel, hot, flat],
  );
  const dragging = useRef<number | null>(null);
  function change(next: Item[]) {
    U([...undo, items]);
    R([]);
    set(next);
  }
  function cell(x: number, z: number, move?: number) {
    if (x < 0 || z < 0 || x >= n || z >= n) return;
    const target = map.get(key(x, z));
    if (live) {
      S(target?.id ?? -99999);
      return;
    }
    if (move !== undefined) {
      change(items.map((a) => (a.id === move ? { ...a, x, z } : a)));
      S(move);
      return;
    }
    if (tool >= 0) {
      const id = Math.min(-101, ...items.map((a) => a.id)) - 1;
      change([
        ...items.filter((a) => tool !== 9 || a.k !== 9),
        { id, k: tool, x, z, r: 0 },
      ]);
      S(id);
      K(-1);
    } else if (target) S(target.id);
    else if (chosen)
      change(items.map((a) => (a === chosen ? { ...a, x, z } : a)));
  }
  function done() {
    if (bad.size) {
      notify([...bad.values()][0]);
      return;
    }
    update((a) => {
      money(a, -Math.max(0, planCost(items) - planCost(a.items)));
      a.items = items;
      a.manual = undo.length > 0 || a.manual;
    });
    ui({ panel: "" });
  }
  return (
    <div className={"hall " + (live ? "live" : "")}>
      <div className="hallview">
        {flat ? (
          <div
            className="plan"
            style={{ gridTemplateColumns: "repeat(" + n + ",1fr)" }}
          >
            {Array.from({ length: n * n }, (_, i) => {
              const x = i % n,
                z = Math.floor(i / n),
                a = map.get(key(x, z)),
                problem = a && bad.has(a.id);
              return (
                <button
                  key={i}
                  aria-label={
                    a
                      ? catalogue[a.k] + " " + x + " " + z
                      : "Cell " + x + " " + z
                  }
                  draggable={!!a && !live}
                  onDragStart={() => (dragging.current = a!.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragging.current !== null) cell(x, z, dragging.current);
                    dragging.current = null;
                  }}
                  onClick={() => cell(x, z)}
                  style={{
                    background: problem
                      ? "#d84134"
                      : hot
                        ? "hsl(" + 210 * (1 - heat(current, x, z)) + " 85% 74%)"
                        : a
                          ? a.k < 2
                            ? tones[condition(g, a, current)]
                            : "#ffcc70"
                          : x % 4 === 0 || z % 4 === 0
                            ? "#6a878b"
                            : "#fff9eb",
                    outline: a?.id === sel ? "3px solid #112f32" : "",
                    transform: "rotate(" + (a?.r || 0) * 90 + "deg)",
                  }}
                >
                  {problem ? "!" : a ? codes[a.k] : ""}
                </button>
              );
            })}
          </div>
        ) : (
          <Canvas
            orthographic
            dpr={g.low ? 1 : [1, 1.5]}
            gl={{ antialias: !g.low }}
          >
            <Controls n={n} />
            <hemisphereLight intensity={1.9} />
            <directionalLight position={[5, 12, 4]} intensity={1.8} />
            <group position={[-off, 0, -off]}>
              {model && <primitive object={model} />}
              {live && g.phase === "open" && g.period > 0 && (
                <Crowd n={n} g={g} />
              )}{" "}
              {current
                .filter((a) => [9, 4, 7].includes(a.k))
                .map((a) => (
                  <Board key={a.id} a={a} g={g} />
                ))}
              <mesh
                rotation-x={-Math.PI / 2}
                position={[off, 0.01, off]}
                onClick={(e) => {
                  if (e.delta < 6)
                    cell(
                      Math.round(e.point.x + off),
                      Math.round(e.point.z + off),
                    );
                }}
              >
                <planeGeometry args={[n, n]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
            </group>
          </Canvas>
        )}
      </div>
      {!live && (
        <div className="hallbar row">
          <Mark logo={g.logo} size={34} />
          <b>Hall plan · {gb(planCost(items))}</b>
          {webgl && (
            <button onClick={() => F(!flat)}>
              {flat ? "3D view" : "Flat plan"}
            </button>
          )}
          <button onClick={() => H(!hot)} className={hot ? "active" : ""}>
            Heatmap
          </button>
          <button
            onClick={() => {
              change(arrange(g, true));
              S(-99999);
              K(-1);
            }}
          >
            Auto-arrange
          </button>
          <button
            disabled={!undo.length}
            aria-label="Undo"
            onClick={() => {
              R([...redo, items]);
              set(undo.at(-1)!);
              U(undo.slice(0, -1));
            }}
          >
            <Undo2 />
          </button>
          <button
            disabled={!redo.length}
            aria-label="Redo"
            onClick={() => {
              U([...undo, items]);
              set(redo.at(-1)!);
              R(redo.slice(0, -1));
            }}
          >
            <Redo2 />
          </button>
          <button className="primary" onClick={done}>
            Save plan
          </button>
          <button aria-label="Discard edits" onClick={() => ui({ panel: "" })}>
            <X />
          </button>
        </div>
      )}
      {!live && (
        <div className="tools row">
          <select
            aria-label="Catalogue"
            value={tool}
            onChange={(e) => K(+e.target.value)}
          >
            <option value={-1}>Select / move</option>
            {catalogue.map((a, i) => (
              <option key={i} value={i}>
                {a} · {gb(prices[i])}
              </option>
            ))}
          </select>
          {chosen && (
            <>
              <button
                aria-label="Rotate"
                onClick={() =>
                  change(
                    items.map((a) =>
                      a === chosen ? { ...a, r: (a.r + 1) % 4 } : a,
                    ),
                  )
                }
              >
                <RotateCw />
              </button>
              <button aria-label="Duplicate" onClick={() => K(chosen.k)}>
                <Copy />
              </button>
              {chosen.id < 0 && chosen.k !== 9 && (
                <button
                  aria-label="Remove"
                  onClick={() => change(items.filter((a) => a !== chosen))}
                >
                  <Trash2 />
                </button>
              )}
            </>
          )}
          <small>
            {bad.size ? (
              <strong style={{ color: "#ab2d21" }}>
                {[...bad.values()][0]}
              </strong>
            ) : tool >= 0 ? (
              "Tap a plot to place it."
            ) : chosen ? (
              "Tap a vacant plot to move."
            ) : (
              "Pick a plot or choose from the catalogue. Drag to orbit, scroll to zoom."
            )}
          </small>
        </div>
      )}
      {chosen && (
        <button className="standInfo" onClick={() => S(-99999)}>
          <span>
            {stand ? firms[stand.id % firms.length] : catalogue[chosen.k]}
            <small>
              {stand &&
                area(g, stand.size) +
                  " · " +
                  personalities[stand.id % personalities.length]}{" "}
              {chosen.k < 2 && status[condition(g, chosen, current)]} · Footfall{" "}
              {Math.round(100 * heat(current, chosen.x, chosen.z))}%
            </small>
          </span>
          <X size={16} />
        </button>
      )}
    </div>
  );
}
