import React, { useMemo, useRef, useLayoutEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { activity, path, type Point, frameClock } from "./engine/office";
import { avatar, person, office } from "./models";
import { ui, useGame } from "./store";
import { moodName, type Game } from "./engine/game";
import { webgl } from "./graphics";
export { webgl };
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
      ? Math.min(h / 2.68, w / 1.9)
      : Math.min(w / (home && !m ? 25.2 : 15.9), h / (home && m ? 22 : 13.8));
    if (home)
      c.setViewOffset(w, h, m ? 0 : -w * 0.172, m ? -h * 0.17 : 0, w, h);
    else c.clearViewOffset();
    c.updateProjectionMatrix();
  }, [size, home, solo, camera]);
  return null;
}
function Light({ low, autumn = false }: { low: boolean; autumn?: boolean }) {
  return (
    <>
      <hemisphereLight
        args={[
          autumn ? "#ffebd4" : "#fff8ec",
          autumn ? "#ffbd98" : "#ffdbc8",
          1.65,
        ]}
      />
      <directionalLight
        color={autumn ? "#ffdfb8" : "#ffffff"}
        position={autumn ? [6, 8, 4] : [4, 10, 5]}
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
function useFigurine(
  a: number[],
  dep: number | undefined,
  photo?: string,
  selected = false,
  sad = false,
) {
  const [image, loaded] = React.useState<{ src: string; map: T.Texture }>();
  React.useEffect(() => {
    if (!photo) return;
    let live = true;
    const tex = new T.TextureLoader().load(
      photo,
      (map) => {
        if (!live) return;
        map.colorSpace = T.SRGBColorSpace;
        loaded({ src: photo, map });
      },
      undefined,
      () => {
        if (live) loaded(undefined);
      },
    );
    return () => {
      live = false;
      tex.dispose();
    };
  }, [photo]);
  const map = image?.src === photo ? image?.map : undefined;
  const model = useMemo(
    () => person(a, dep, selected, sad, map),
    [a.join(), dep, selected, sad, map],
  );
  React.useEffect(
    () => () =>
      model.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh && o.name === "facePrint") o.material.dispose();
        if (o instanceof T.Mesh && o.geometry instanceof T.RingGeometry) {
          o.geometry.dispose();
          o.material.dispose();
        }
      }),
    [model],
  );
  return model;
}
export function Preview({
  photo,
  a,
  dep = -1,
  angle = 0.27,
}: {
  a: number[];
  photo?: string;
  dep?: number;
  angle?: number;
}) {
  const model = useFigurine(a, dep, photo);
  return webgl ? (
    <div className="avatarModel" style={{ height: 164 }}>
      <Canvas orthographic resize={{ offsetSize: true }} frameloop="demand">
        <Camera solo home={false} />
        <Light low />
        <primitive object={model} rotation-y={angle} />
      </Canvas>
    </div>
  ) : null;
}
// Each desk has its own side of the room. Keep the front lane for the director.
const stations: Point[] = [
  [-2.5, 0],
  [0, 0],
  [-2.25, -2.5],
  [0.5, -2.5],
  [-2.25, 2.5],
  [0.5, 2.5],
  [3.85, -2.54],
];
const stops: Point[][] = [
  [
    [-4.5, 1.5],
    [-4.5, -2.5],
    [-3, 2.5],
    [-4.5, 0],
    [-3, -2.5],
  ],
  [
    [3, 2.5],
    [4, -2.5],
    [2, 1.5],
    [2, -1.5],
    [0, -2.5],
  ],
];

function Actor({ i, g, home }: { i: number; g: Game; home: boolean }) {
  const s = i < 0 ? null : g.team[i],
    id = s?.id ?? -2,
    selected = useGame((x) => x.selected === id),
    a = s ? (s.look.length ? s.look : avatar(id)) : g.avatar,
    sad = !!s && ["Fed up", "Frazzled"].includes(moodName(s));
  const obj = useFigurine(a, s?.dep, s ? s.face : g.face, selected, sad);
  const [head, left, right] = useMemo(
    () => ["head", "leftArm", "rightArm"].map((n) => obj.getObjectByName(n)!),
    [obj],
  );
  const ref = useRef<T.Group>(null),
    time = useRef(0);
  const chair = a[11] === 2;
  const animation = useRef({ week: g.week, clock: g.clock, heading: 0.32 });
  const feet = useMemo(
    () => [obj.getObjectByName("leftLeg")!, obj.getObjectByName("rightLeg")!],
    [obj],
  );
  const [x, z] = home
    ? [
        [-1.9, 1.69],
        [0.34, 0.36],
        [2.59, -0.62],
      ][i + 1]
    : i < 0
      ? [1.5, 3.5]
      : stations[i];
  const atDesk = i >= 2;
  const task = s ? activity(s, g.week) : 2;
  const route = useMemo(
    () =>
      atDesk
        ? [[x, z] as Point]
        : path([x, z], s ? stops[i][task] : [-1.5, 3.5], g.office),
    [task, i, x, z, g.office.join()],
  );
  useFrame((_, dt) => {
    const r = ref.current;
    if (!r || reduced) return;
    const speed = home
      ? 1
      : useGame.getState().panel
        ? 0
        : useGame.getState().speed;
    const state = animation.current;
    if (state.week !== g.week) {
      state.week = g.week;
      state.clock = g.clock;
      state.heading = 0.32;
    }
    const delta = Math.min(0.08, dt) * speed;
    time.current += delta;
    // Interpolate continuously across logical ticks, even at 4×. Never rewind
    // when the fractional part of a second rolls over.
    state.clock = frameClock(state.clock, g.clock, speed, dt);
    const t = time.current,
      k = home ? 0 : state.clock;
    const distance = (route.length - 1) * 0.5;
    const duration = Math.max(2, distance / 1.12);
    const depart = [7, 2, 5][i + 1] ?? 0,
      back = 35 - depart / 2;
    const d =
      home || atDesk
        ? 0
        : Math.max(
            0,
            Math.min(1, (k - depart) / duration, (back - k) / duration),
          );
    const f = d * (route.length - 1),
      l = Math.floor(f),
      a = route[l],
      b = route[l + 1] ?? a;
    const moving = d > 0 && d < 1 && distance > 0;
    const step =
      moving && !chair
        ? Math.sin(distance * d * 10) * Math.min(1, d * 10, (1 - d) * 10)
        : 0;
    const wave =
      !moving && selected && t % 5 < 1.5
        ? Math.sin(((t % 5) * Math.PI) / 1.5)
        : 0;
    const idle = Math.sin(t * 2.5 + i * 1.7);
    left.rotation.x = chair ? -0.4 : -step * 0.49 - 0.16;
    right.rotation.x = chair ? -0.4 : step * 0.49 - 0.21;
    right.rotation.z = 0.12 + wave * (2.14 + 0.21 * Math.sin(t * 17));
    if (atDesk && !wave) {
      const type = Math.sin(11 * t + i) * 0.093;
      right.rotation.x = -0.98 + type;
      left.rotation.x = -0.83 - type;
    }
    head.position.y = 1.444 + idle * 0.009 + Math.abs(step) * 0.007;
    head.rotation.x = -0.23 + idle * 0.029 + (sad ? 0.15 : 0);
    head.rotation.y = Math.sin(t * 1.4 + i) * 0.105;
    head.rotation.z = step * 0.035 + wave * 0.12;
    feet[0].rotation.x = step * 0.43;
    feet[1].rotation.x = -step * 0.43;
    r.position.set(
      home ? x : a[0] + (b[0] - a[0]) * (f - l),
      0.065 + Math.abs(step) * 0.031,
      home ? z : a[1] + (b[1] - a[1]) * (f - l),
    );
    const target = moving
      ? Math.atan2(b[0] - a[0], b[1] - a[1]) + (k > 20 ? Math.PI : 0)
      : (atDesk && !selected
          ? [0, 0, -0.28, -0.27, 2.96, 3.16, -0.68][i]
          : 0.32) +
        0.19 * Math.sin(t * 0.87 + i);
    const diff = target - state.heading;
    state.heading +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-10 * delta));
    r.rotation.y = state.heading;
    r.rotation.z = chair ? 0 : 0.014 * Math.sin(t * 2.2) + step * 0.026;
    r.rotation.x = sad ? 0.12 : 0;
  });
  return (
    <group
      ref={ref}
      position={[x, 0.065, z]}
      onClick={(e) => {
        e.stopPropagation();
        if (!home) ui({ selected: id, panel: s ? "Person" : "Event Director" });
      }}
    >
      <primitive object={obj} />
    </group>
  );
}
function Room({ g, home }: { g: Game; home: boolean }) {
  const chosen = useGame((s) => s.selected);
  const present = g.team
    .filter((s) => !s.wait && !s.off)
    .sort((a, b) => Number(!!b.face) - Number(!!a.face));
  const focus = present.find((s) => s.id === chosen);
  const mainSales = present.find((s) => s.dep !== 2) ?? present[0];
  const first = focus && focus.dep !== 2 ? focus : mainSales;
  const second =
    (focus && focus.dep === 2 && focus !== first
      ? focus
      : present.find((s) => s !== first && s.dep === 2)) ??
    present.find((s) => s !== first);
  const local = {
    ...g,
    team: [
      first,
      second,
      ...present.filter((s) => s !== first && s !== second),
    ].filter((x) => x !== undefined),
  };
  const room = useMemo(() => office(g.office, home), [g.office.join(), home]);
  return (
    <>
      <Camera home={home} />
      <Light low={g.low} autumn={g.season === "Autumn"} />
      <primitive object={room} />
      <Actor i={-1} g={g} home={home} />
      {local.team
        .slice(0, home ? 2 : g.low ? 4 : stations.length)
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
