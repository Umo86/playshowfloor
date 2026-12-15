import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { colours, skin, hair } from "./data/config";
import { names } from "./data/people";
import { ui, useGame } from "./store";
import { type Game } from "./engine/game";
const count = 160;
const activities = [
  "Looking for a supplier",
  "Queuing for a toastie",
  "Resting my feet",
  "Where are the toilets?",
  "Trying to read the map",
  "Collecting another tote bag",
];
export function Visitor({ id, g }: { id: number; g: Game }) {
  return (
    <>
      <h2>{names[id % names.length]}</h2>
      <p>{activities[(id + g.period) % 6]}</p>
      {["Supplier matches", "Food", "Rest", "Toilets", "Finding the way"].map(
        (n, i) => (
          <div className="line split" key={n}>
            {n}
            <progress
              max={100}
              value={(id * 13 + i * 17 + g.period * 11) % 100}
            />
          </div>
        ),
      )}
      <p>
        {g.incidents.length
          ? "“I could do with some help over here.”"
          : "“I only came for one meeting. I’ve got three bags.”"}
      </p>
    </>
  );
}
export function Crowd({ n, g }: { n: number; g: Game }) {
  const t = useRef(0),
    low = g.low;
  const { mesh, parts } = useMemo(() => {
    const parts = low ? 3 : 6;
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshLambertMaterial(),
      count * parts,
    );
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < count; i++)
      for (let j = 0; j < parts; j++)
        mesh.setColorAt(
          i * parts + j,
          new T.Color(
            [
              colours[i % 8],
              skin[i % 5],
              hair[(i * 3) % 5],
              "#213647",
              "#f9db8e",
              "#fffcf4",
            ][j],
          ),
        );
    return { mesh, parts };
  }, [low]);
  const obj = useMemo(() => new T.Object3D(), []);
  useFrame((_, delta) => {
    const { speed, panel } = useGame.getState();
    if (
      !panel &&
      speed &&
      g.card < 0 &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      t.current += Math.min(delta, 0.1);
    const time = t.current;
    for (let i = 0; i < count; i++) {
      const k = (i + g.period) % 6,
        lane = 4 * (1 + (Math.floor(i / 2) % Math.max(1, ((n - 5) / 4) | 0))),
        walk = k !== 2 && k !== 1;
      let u = (i * 11.137 + time * (walk ? 0.47 : 0.022)) % (2 * (n - 2)),
        v = lane + Math.sin(i * 23) * 0.33;
      const reverse = u > n - 2;
      u = 1 + (reverse ? 2 * (n - 2) - u : u);
      let x = i % 2 ? u : v,
        z = i % 2 ? v : u;
      if (i < 14) {
        x = Math.round(n * 0.5) + 0.12;
        z = n - 1 - i * 0.27;
      }
      const h =
        k === 2
          ? 0.055
          : walk
            ? 0.098 + Math.abs(Math.sin(time * 5 + i)) * 0.015
            : 0.098;
      function put(
        j: number,
        dx: number,
        y: number,
        w: number,
        b: number,
        d: number,
        dz = 0,
      ) {
        obj.position.set(x + dx, y, z + dz);
        obj.scale.set(w, b, d);
        obj.updateMatrix();
        mesh.setMatrixAt(i * parts + j, obj.matrix);
      }
      put(0, 0, h + 0.065, 0.126, 0.15, 0.095);
      put(1, 0, h + 0.2, 0.152, 0.145, 0.142);
      put(2, 0, h + 0.274, 0.16, 0.06, 0.154);
      if (!low) {
        put(3, 0, h / 2, 0.093, h, 0.09);
        put(4, 0.091, h, 0.063, 0.116, 0.095);
        put(5, 0, h + 0.092, 0.041, 0.05, 0.014, 0.05);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <primitive
      object={mesh}
      onClick={(e: { instanceId: number; stopPropagation: () => void }) => {
        e.stopPropagation();
        ui({ selected: Math.floor(e.instanceId / parts), panel: "Visitor" });
      }}
    />
  );
}
