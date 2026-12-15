import { Worksite } from "./Worksite";
import { workPlan, cycle, prioritize, type Plan } from "./engine/floor";
import React, { useMemo, useState, useRef, useEffect } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Undo2, Redo2, RotateCw, Copy, Trash2, X } from "./Icons";
import { catalogue, codes, prices, status, tones } from "./data/hall";
import { exhibitorName, personalities } from "./data/people";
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
import { ui, update, notify, useGame } from "./store";
import { Mark } from "./Brand";
import { gb, area, ink } from "./Setup";
type Lens = "overview" | "follow" | "free";
function Controls({
  n,
  plan,
  live,
  lens,
  onFree,
  rate,
  clock,
  onTick,
}: {
  n: number;
  plan: Plan;
  live: boolean;
  lens: Lens;
  onFree: () => void;
  rate: number;
  clock: React.MutableRefObject<number>;
  onTick: (second: number) => void;
}) {
  const controls = useRef<OrbitControls | null>(null);
  const settings = useRef({ lens, onFree });
  settings.current = { lens, onFree };
  const last = useRef(-1);
  const aim = useMemo(() => new T.Vector3(), []);
  const snap = useRef(true);
  useFrame((_, dt) => {
    const o = controls.current;
    if (!o || !live) return;
    if (!document.hidden && !useGame.getState().panel)
      clock.current += Math.min(0.1, dt) * rate;
    if (plan.jobs.length) {
      clock.current = Math.min(clock.current, plan.duration);
      const second = Math.floor(clock.current);
      if (last.current !== second) {
        last.current = second;
        onTick(second);
      }
    }
    if (lens === "free") return;
    const close = lens === "follow";
    const off = (n - 1) / 2;
    const job =
      plan.jobs[
        Math.min(
          plan.jobs.length - 1,
          Math.floor(clock.current / cycle) * plan.crews,
        )
      ];
    const centre = 4 * Math.round(off / 4);
    aim.set(
      close ? (job?.x ?? centre) - off : 0,
      close ? 0.22 : 0,
      close ? (job?.z ?? centre) - off : 0,
    );
    const alpha =
      snap.current ||
      !rate ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : 1 - Math.exp(-dt * 6);
    snap.current = false;
    const c = camera as T.OrthographicCamera;
    aim.sub(o.target).multiplyScalar(alpha);
    o.target.add(aim);
    c.position.add(aim);
    const overview = Math.min(size.width, size.height * 0.86) / (n * 1.48);
    const zoom = close
      ? Math.min(size.width / 4.65, size.height / 5.8)
      : overview;
    c.zoom += (zoom - c.zoom) * alpha;
    c.updateProjectionMatrix();
    o.update();
  }, -1);
  const { camera, gl, size } = useThree();
  useEffect(() => {
    const c = camera as T.OrthographicCamera;
    c.position.set(n * 0.57, n * 1.07, n);
    c.zoom = Math.min(size.width, size.height * 0.86) / (n * 1.48);
    c.updateProjectionMatrix();
    const o = new OrbitControls(c, gl.domElement);
    o.maxPolarAngle = 1.45;
    o.minZoom = c.zoom * 0.5;
    o.maxZoom = Math.max(c.zoom * 8, 260);
    controls.current = o;
    snap.current = true;
    const manual = () => settings.current.onFree();
    o.addEventListener("start", manual);
    o.listenToKeyEvents(window);
    o.update();
    function keys(e: KeyboardEvent) {
      if (["+", "-", "q", "e"].includes(e.key)) manual();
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
      controls.current = null;
      o.removeEventListener("start", manual);
      o.stopListenToKeyEvents();
      o.dispose();
      window.removeEventListener("keydown", keys);
    };
  }, [camera, n, size, gl]);
  return null;
}
function NewBookings({ model, items }: { model: T.Group; items: Item[] }) {
  const previous = useRef(items);
  const time = useRef(2);
  const rising = useRef<{ m: T.InstancedMesh; i: number; base: T.Matrix4 }[]>(
    [],
  );
  const ring = useRef<T.Mesh>(null);
  const matrix = useMemo(() => new T.Matrix4(), []);
  React.useLayoutEffect(() => {
    const old = previous.current;
    previous.current = items;
    const changed = items.filter(
      (a) => !old.some((b) => b.id === a.id && b.level === a.level),
    );
    if (
      !changed.length ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    rising.current = [];
    time.current = 0;
    for (const m of model.children) {
      if (!(m instanceof T.InstancedMesh)) continue;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, matrix);
        const [x, y, z] = matrix.elements.slice(12);
        if (
          y > 0 &&
          changed.some(
            (a) => Math.abs(x - a.x) < 0.49 && Math.abs(z - a.z) < 0.49,
          )
        )
          rising.current.push({ m, i, base: matrix.clone() });
      }
    }
    const a = changed.at(-1)!;
    ring.current?.position.set(a.x, 0.084, a.z);
  }, [items, model]);
  useFrame((_, dt) => {
    if (time.current >= 1) return;
    const t = (time.current = Math.min(
      1,
      time.current + Math.min(0.065, dt) * 1.5,
    ));
    const height =
      (1 - t) ** 3 * 0.88 + 0.12 * Math.sin(t * Math.PI * 3) * (1 - t);
    for (const { m, i, base } of rising.current) {
      matrix.copy(base);
      matrix.elements[13] += height;
      m.setMatrixAt(i, matrix);
      m.instanceMatrix.needsUpdate = true;
    }
    if (ring.current) {
      ring.current.visible = t < 1;
      ring.current.scale.setScalar(0.54 + t * 0.85);
      (ring.current.material as T.MeshBasicMaterial).opacity = 1 - t;
    }
  });
  return (
    <mesh ref={ring} visible={false} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.91, 1, 48]} />
      <meshBasicMaterial color="#ffbe33" transparent depthWrite={false} />
    </mesh>
  );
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
  useEffect(() => () => tex.dispose(), [tex]);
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
  b(c, -0.125, c, n + 0.1, 0.2, n + 0.1, "#182332");
  b(c, 0.37, -0.55, n, 0.9, 0.12, "#ded5bc");
  b(-0.55, 0.38, c, 0.12, 0.9, n, "#ded5bc");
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
            ? "#354765"
            : (i + j) % 2
              ? "#eee6d5"
              : "#faf5e6",
      );
    }
    // Wayfinding follows the same module as the plan.
    if (i % 4 === 0 && !hot) {
      for (let j = 2; j < n; j += 4)
        for (const across of [false, true]) {
          const x = across ? j : i,
            z = across ? i : j;
          for (const side of [-1, 1]) {
            const offset = 0.07 * side;
            b(
              x + (across ? 0 : offset),
              0.002,
              z + (across ? offset : 0),
              0.055,
              0.01,
              0.2,
              "#b6cce0",
              (across ? Math.PI / 2 : 0) - side * 0.73,
            );
          }
        }
    }
    if (i % 4 === 2) {
      for (const side of [false, true]) {
        const x = side ? i : -0.53,
          z = side ? -0.53 : i;
        b(x, 0.72, z, 0.19, 1.44, 0.19, "#332f2a");
        b(x, 1.46, z, 0.28, 0.12, 0.28, "#728aa3");
        b(x, 0.23, z, 0.23, 0.32, 0.23, "#f7bf41");
        b(x, 1.14, z, side ? 3.9 : 0.14, 0.105, side ? 0.14 : 3.9, "#282431");
        b(
          x + (side ? 0 : 0.09),
          1.15,
          z + (side ? 0.09 : 0),
          side ? 2.7 : 0.025,
          0.05,
          side ? 0.025 : 2.7,
          "#fff4bf",
        );
      }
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
      const sx = (a.plot?.w ?? 4) / 4,
        sz = (a.plot?.d ?? 4) / 4;
      b(
        x + (dx * co + dz * s) * sx,
        y,
        z + (dz * co - dx * s) * sz,
        w * sx,
        h,
        d * sz,
        col,
        angle,
      );
    }
    part(0, 0.024, 0, 0.95, 0.05, 0.95, tone);
    if (a.level) {
      const accent = ["#ffd462", "#6de7ec", "#ef8455"][a.level - 1];
      for (const d of [-1, 1]) {
        part(0.46 * d, 0.067, 0, 0.04, 0.056, 0.96, accent);
        part(0, 0.067, 0.46 * d, 0.96, 0.056, 0.04, accent);
      }
      for (let i = 0; i < a.level; i++)
        part(-0.32 + i * 0.17, 0.115, 0.394, 0.125, 0.1, 0.12, accent);
      if (a.k === 10) {
        for (const d of [-1, 1])
          part(0.33 * d, 0.46, -0.28, 0.08, 0.86, 0.08, "#14243c");
        part(0, 0.92, -0.28, 0.91, 0.22, 0.12, accent);
        for (let j = 0; j < a.level; j++)
          part(-0.22 + j * 0.22, 0.93, -0.21, 0.13, 0.11, 0.018, "#293b4f");
      }
    }
    if (k < 2 && (a.id === -500 || (a.id < 0 && a.plot))) {
      part(0, 0.07, 0, 0.84, 0.038, 0.84, "#253752");
      part(0, 0.094, 0, 0.56, 0.012, 0.101, "#d3f875");
      part(0, 0.094, 0, 0.101, 0.012, 0.56, "#d3f875");
      continue;
    }
    if (k < 2) {
      const brand = ["#f37b4b", "#11836b", "#ffb61f", "#ed4425", "#304cd0"][
        Math.abs(a.id) % 5
      ];
      part(0, 0.34, -0.39, 0.89, 0.61, 0.06, "#fffcf1");
      part(0, 0.48, -0.346, 0.67, 0.22, 0.035, brand);
      for (let i = 0; i < 3; i++)
        part(
          -0.16 + i * 0.13,
          0.47,
          -0.322,
          0.075,
          0.06 + 0.035 * i,
          0.012,
          "#fff",
        );
      part(0.27, 0.064, 0.12, 0.26, 0.018, 0.31, "#20384b");
      if (k === 0) part(-0.42, 0.34, 0, 0.05, 0.61, 0.85, "#fdf5e9");
      else {
        part(0.34, 0.41, -0.27, 0.13, 0.78, 0.12, brand);
        part(-0.34, 0.41, -0.27, 0.13, 0.78, 0.12, brand);
      }
      part(0, 0.72, -0.39, 0.96, 0.17, 0.1, brand);
      part(0, 0.725, -0.331, 0.56, 0.033, 0.018, "#fffcf1");
      part(-0.14, 0.18, 0.17, 0.47, 0.26, 0.23, "#fff6dc");
      part(-0.14, 0.32, 0.17, 0.5, 0.044, 0.25, brand);
      cyl(x + 0.21, 0.17, z + 0.13, 0.16, 0.24, 0.16, "#374e52");
    } else if (k === 6) {
      plant(x, 0.03, z, 0.65);
      if (a.level && a.level >= 2) plant(x - 0.28, 0.03, z + 0.21, 0.48);
      if (a.level === 3) plant(x + 0.25, 0.03, z - 0.28, 0.5);
    } else if (k === 9) {
      for (const d of [-1.22, 1.22])
        part(d, 0.62, 0, 0.11, 1.21, 0.11, g.brand[1]);
    } else if (k === 2) {
      part(0, 0.47, -0.38, 0.99, 0.84, 0.1, "#203e45");
      part(0, 0.51, -0.31, 0.86, 0.53, 0.04, "#29385e");
      for (let i = 0; i < 5; i++)
        part(
          -0.24 + i * 0.12,
          0.46,
          -0.282,
          0.067,
          0.08 + 0.2 * Math.abs(Math.sin(i + (a.level || 0))),
          0.02,
          "#c8f963",
        );

      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          part((i - 1) * 0.29, 0.17, j * 0.32, 0.24, 0.22, 0.21, g.brand[1]);
    } else if (k === 3) {
      cyl(x, 0.38, z, 0.1, 0.72, 0.1, "#fff");
      cyl(x, 0.85, z, 0.96, 0.14, 0.96, "#e67048");
      part(0, 0.18, 0, 0.78, 0.29, 0.56, "#ffe4a3");
      for (let i = 0; i < 5; i++)
        part((i - 2) * 0.142, 0.19, 0.29, 0.072, 0.245, 0.024, "#df613e");
      if (a.level)
        for (let i = 0; i < a.level; i++)
          cyl(
            x - 0.22 + 0.22 * i,
            0.39,
            z + 0.18,
            0.105,
            0.135,
            0.1,
            "#fffaf0",
          );
    } else if (k !== 8) {
      part(0, 0.22, 0, 0.8, 0.36, 0.46, g.brand[1]);
      part(0, 0.43, 0, 0.9, 0.07, 0.54, "#fffbed");
      if (k > 9) part(0, 0.48, -0.32, 0.89, 0.86, 0.12, tone);
    }
  }
  return build();
}
type HallProps = {
  g: Game;
  live?: boolean;
  zoomed?: boolean;
  place?: (x: number, z: number) => void;
};
export function Hall({ g, live = false, place, zoomed }: HallProps) {
  const n = width(g),
    all = useMemo(
      () => arrange(g),
      [JSON.stringify(g.items), JSON.stringify(g.stands), g.gross],
    ),
    plan = useMemo(() => workPlan(g, all), [all, g.phase, g.period, g.day]),
    clock = useRef(0),
    [second, onTick] = useState(0),
    [rate, setRate] = useState(() =>
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1,
    ),
    [lens, setLens] = useState<Lens>(live && !place ? "follow" : "overview"),
    [message, say] = useState(""),
    base = useMemo(() => {
      if (!live || g.phase === "open" || place) return all;
      const fixed = new Set(
        all
          .filter((a) => a.id >= 0)
          .slice(0, plan.fixed)
          .map((a) => a.id),
      );
      return all.filter((a) => a.id < 0 || fixed.has(a.id));
    }, [all, plan, live, g.phase]),
    [items, set] = useState(base),
    [undo, U] = useState<Item[][]>([]),
    [redo, R] = useState<Item[][]>([]),
    [flat, F] = useState(!webgl),
    [hot, H] = useState(false),
    [sel, S] = useState(-99999),
    [tool, K] = useState(-1);
  useEffect(() => {
    if (place) setLens(zoomed ? "follow" : "overview");
  }, [zoomed, n]);
  const current = live ? base : items,
    chosen = current.find((a) => a.id === sel),
    bad = issues(current, n),
    map = new Map((live ? all : current).map((a) => [key(a.x, a.z), a])),
    stand = g.stands.find((a) => a.id === sel),
    off = (n - 1) / 2;
  const model = useMemo(
    () => (flat ? null : build(g, current, hot, sel)),
    [current, sel, hot, flat],
  );
  useEffect(
    () => () => {
      model?.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
      });
    },
    [model],
  );
  const dragging = useRef<number | null>(null);
  function change(next: Item[]) {
    U([...undo, items]);
    R([]);
    set(next);
  }
  function cell(x: number, z: number, move?: number) {
    if (x < 0 || z < 0 || x >= n || z >= n) return;
    const target =
      all.find(
        (a) =>
          a.plot &&
          Math.abs(x - a.x) < a.plot.w / 8 + 0.5 &&
          Math.abs(z - a.z) < a.plot.d / 8 + 0.5,
      ) ?? map.get(key(x, z));
    if (place) {
      place(x, z);
      return;
    }
    if (live) {
      if (target && plan.jobs.some((a) => a.id === target.id)) {
        const sent = prioritize(plan, target.id, clock.current);
        const index = plan.jobs.indexOf(target);
        say(
          sent
            ? "Next crew assigned · " + exhibitorName(target.id, g.type)
            : index < Math.floor(clock.current / cycle) * plan.crews
              ? "Work complete"
              : "Crew on site",
        );
        S(-99999);
        return;
      }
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
            shadows={g.low ? false : "soft"}
            dpr={g.low ? 1 : [1, 1.5]}
            gl={{ antialias: !g.low }}
          >
            <Controls
              n={n}
              plan={plan}
              live={live}
              lens={lens}
              onFree={() => setLens("free")}
              rate={rate}
              clock={clock}
              onTick={onTick}
            />
            <hemisphereLight
              color="#fff8ec"
              groundColor="#c7d0f2"
              intensity={1.72}
            />
            <directionalLight
              position={[n * 0.5, n * 1.4, n * 0.74]}
              intensity={2.08}
              castShadow={!g.low}
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-left={-n * 0.78}
              shadow-camera-right={n * 0.78}
              shadow-camera-top={n * 0.78}
              shadow-camera-bottom={-n * 0.78}
              shadow-camera-far={n * 3}
              shadow-normalBias={0.012}
              shadow-bias={-0.00008}
            />

            <group position={[-off, 0, -off]}>
              {model && <primitive object={model} />}
              {model && place && <NewBookings model={model} items={all} />}
              {live && !place && plan.jobs.length > 0 && (
                <Worksite g={g} items={all} plan={plan} clock={clock} />
              )}
              {live && g.phase === "open" && g.period > 0 && (
                <Crowd n={n} g={g} clock={clock} />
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
      {live && !place && !flat && (
        <div className="floorTools">
          <div className="row">
            <button
              onClick={() => setLens(lens === "follow" ? "overview" : "follow")}
            >
              {lens === "follow"
                ? "Full hall"
                : plan.jobs.length
                  ? "Follow crew"
                  : "Aisle view"}
            </button>
            {plan.jobs.length > 0 && second >= plan.duration ? (
              <button
                onClick={() => {
                  clock.current = 0;
                  onTick(0);
                  setRate(1);
                  setLens("follow");
                  say("");
                }}
              >
                Replay
              </button>
            ) : (
              <button
                aria-label={rate ? "Pause floor" : "Play floor"}
                onClick={() => setRate(rate ? 0 : 1)}
              >
                {rate ? "Pause" : "Play"}
              </button>
            )}
            <button
              aria-label="Floor speed"
              onClick={() => setRate(rate === 1 ? 3 : 1)}
            >
              {rate === 3 ? "3×" : "1×"}
            </button>
          </div>
          <small>
            {plan.jobs.length
              ? Math.min(
                  plan.jobs.length,
                  Math.floor(second / cycle) * plan.crews,
                ) +
                " / " +
                plan.jobs.length +
                (plan.removing ? " removed" : " assembled")
              : g.phase === "open"
                ? "Tap a visitor or stand"
                : "No stands booked"}
          </small>
          {plan.jobs.length > 0 && second < plan.duration && (
            <>
              <progress max={plan.duration} value={second} />
              <small>{message || "Tap a waiting plot to move it up"}</small>
            </>
          )}
        </div>
      )}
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
            {stand ? exhibitorName(stand.id, g.type) : catalogue[chosen.k]}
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
