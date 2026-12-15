import React, { useMemo, useRef, useLayoutEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { activity, destinations, path, type Point } from "./engine/office";
import { avatar, person, office } from "./models";
import { ui, useGame } from "./store";
import { moodName, type Game } from "./engine/game";
export const webgl = !!document.createElement("canvas").getContext("webgl2");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function Camera({ home, solo = false }: { home: boolean; solo?: boolean }) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const c = camera as T.OrthographicCamera,
      m = size.width < 761,
      w = size.width,
      h = size.height;
    c.position.set(8, 10, 14);
    c.lookAt(0, 1, 0);
    c.zoom = solo
      ? h / 2.43
      : Math.min(w / (home && !m ? 25.2 : 15.9), h / (home && m ? 22 : 13.8));
    if (home)
      c.setViewOffset(w, h, m ? 0 : -w * 0.172, m ? -h * 0.17 : 0, w, h);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
  }, [size, home, solo, camera]);
  return null;
}
function Light({ low }: { low: boolean }) {
  return (
    <>
      <hemisphereLight args={["#fff8ec", "#ffdbc8", 1.65]} />
      <directionalLight
        position={[4, 10, 5]}
        intensity={2.12}
        castShadow={!low}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0004}
        shadow-normalBias={0.018}
      />
    </>
  );
}
export function Preview({ a, dep = -1 }: { a: number[]; dep?: number }) {
  const model = useMemo(() => person(a, dep), [a.join(), dep]);
  return webgl ? (
    <div style={{ height: 164 }}>
      <Canvas orthographic frameloop="demand">
        <Camera solo home={false} />
        <Light low />
        <primitive object={model} rotation-y={0.27} />
      </Canvas>
    </div>
  ) : null;
}
const positions = [
  [-2.65, -0.32],
  [0.22, -0.28],
  [2.47, 1.51],
  [-2.65, 2.35],
  [0.26, 2.35],
  [2.41, -2.13],
  [-4.44, 1.2],
  [-0.98, 3.65],
  [-4.4, -2.4],
  [0.54, -2.52],
  [3.3, 2.41],
  [-3.36, 3.52],
];
function Actor({ i, g, home }: { i: number; g: Game; home: boolean }) {
  const s = i < 0 ? null : g.team[i],
    id = s?.id ?? -2,
    selected = useGame((x) => x.selected === id),
    a = s ? (s.look.length ? s.look : avatar(id)) : g.avatar,
    sad = !!s && ["Fed up", "Frazzled"].includes(moodName(s));
  const obj = useMemo(
    () => person(a, s?.dep, selected, sad),
    [id, a.join(), selected, sad, s?.dep],
  );
  const ref = useRef<T.Group>(null),
    time = useRef(0);
  const [x, z] = home
    ? [
        [-1.9, 1.69],
        [0.34, 0.36],
        [2.59, -0.62],
      ][i + 1]
    : i < 0
      ? [1.77, 3.39]
      : positions[i % positions.length];
  const task = s ? activity(s, g.week) : 2;
  const route = useMemo(
    () => path([x, z], s ? destinations[task] : [0, 3.5], g.office),
    [task, x, z, g.office.join()],
  );
  useFrame((_, dt) => {
    const r = ref.current;
    if (!r || reduced) return;
    const speed = home
      ? 1
      : useGame.getState().panel
        ? 0
        : useGame.getState().speed;
    time.current += Math.min(0.1, dt) * Math.min(2, speed);
    const t = time.current,
      k = home ? 0 : g.clock + (t % 1),
      delay = ((id + 3) % 3) * 2;
    const d = home
      ? 0
      : Math.max(0, Math.min(1, (k - delay) / 12, (36 + delay - k) / 12));
    const f = d * (route.length - 1),
      l = Math.floor(f),
      a = route[l],
      b = route[l + 1] ?? a,
      walk = d > 0 && d < 1 && route.length > 1;
    r.position.set(
      home ? x : a[0] + (b[0] - a[0]) * (f - l),
      0.08 + Math.abs(Math.sin(t * 5)) * (walk ? 0.075 : 0.018),
      home ? z : a[1] + (b[1] - a[1]) * (f - l),
    );
    r.rotation.y = walk
      ? Math.atan2(b[0] - a[0], b[1] - a[1]) + (k > 20 ? Math.PI : 0)
      : 0.22 + 0.29 * Math.sin(t * 0.87 + i);
    r.rotation.z = 0.04 * Math.sin(t * 2.2);
    r.rotation.x = sad ? 0.19 : 0;
  });
  return (
    <group
      ref={ref}
      position={[x, 0.08, z]}
      onClick={(e) => {
        e.stopPropagation();
        if (!home) ui({ selected: id, panel: s ? "Person" : "Director" });
      }}
    >
      <primitive object={obj} />
    </group>
  );
}
function Room({ g, home }: { g: Game; home: boolean }) {
  const chosen = useGame((s) => s.selected);
  const present = g.team.filter((s) => !s.wait && !s.off);
  const first = present.find((s) => s.id === chosen) ?? present[0];
  const second =
    present.find((s) => s !== first && s.dep === 2) ??
    present.find((s) => s !== first);
  const local = { ...g, team: [first, second].filter((x) => x !== undefined) };
  const room = useMemo(() => office(g.office, home), [g.office.join(), home]);
  return (
    <>
      <Camera home={home} />
      <Light low={g.low} />
      <primitive object={room} />
      <Actor i={-1} g={g} home={home} />
      {local.team
        .slice(0, 2)
        .map(
          (s, i) =>
            !s.wait &&
            !s.off && <Actor key={s.id} i={i} g={local} home={home} />,
        )}
      <mesh position={[0, -0.592, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <shadowMaterial opacity={0.19} />
      </mesh>
    </>
  );
}
export function World({ g, home }: { g: Game; home: boolean }) {
  return (
    <div className="world">
      {webgl ? (
        <Canvas
          orthographic
          shadows={!g.low}
          dpr={g.low ? 1 : [1, 1.6]}
          gl={{ antialias: true }}
        >
          <Room g={g} home={home} />
        </Canvas>
      ) : (
        <div className="flatroom">
          {g.team.map((s) => (
            <button
              key={s.id}
              onClick={() => ui({ selected: s.id, panel: "Person" })}
            >
              {s.id + 1} · {moodName(s)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
