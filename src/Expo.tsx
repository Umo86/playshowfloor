import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { kit, person, avatar } from "./models";
import { webgl } from "./graphics";
import { SeasonArt } from "./SeasonArt";

const ink = "#252532",
  blue = "#344bec",
  orange = "#ff4822",
  white = "#fff9e9",
  yellow = "#ffbb19",
  pink = "#ffb3b6";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const quarter = Math.PI / 2;
function pavilion() {
  const { block: b, box, cyl, orb, plant, build } = kit();
  // Raised trade-show floor, with painted circulation lanes.
  b(0, -0.32, 0, 11.28, 0.34, 8.5, ink);
  b(0, -0.12, 0, 11.26, 0.16, 8.48, "#e9dabc");
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 8; j++)
      b(
        i - 5,
        -0.036,
        j - 3.5,
        0.991,
        0.07,
        0.991,
        (i + j) % 2 ? "#e8e3d7" : "#f6f1e7",
      );
  b(0, 0.006, -0.04, 11.1, 0.022, 1.45, "#aaa8a9");
  b(0.05, 0.01, 1.89, 2.52, 0.025, 4.48, orange);
  for (const side of [-1, 1]) {
    b(side * 1.15 + 0.05, 0.027, 2, 0.035, 0.012, 4.25, white);
    for (let i = 0; i < 3; i++)
      b(
        0.05 + side * 0.18,
        0.03,
        3.85 - i * 0.37,
        0.46,
        0.009,
        0.12,
        white,
        -side * 0.58,
      );
    for (let i = 0; i < 6; i++)
      b(side * (1.7 + i * 0.64), 0.02, 0.5, 0.34, 0.011, 0.035, white);
  }
  // Blue stand, sheet metal fascia and suspended lamps.
  b(-3.35, 0.08, -2.39, 4.05, 0.16, 3.19, blue);
  b(-3.35, 1.48, -3.86, 4, 2.88, 0.2, blue);
  b(-5.24, 1.48, -2.38, 0.23, 2.88, 3.1, blue);
  for (let z = -3.6; z <= -1; z += 0.24)
    b(-5.09, 1.33, z, 0.1, 2.38, 0.095, "#819eff");
  for (let i = 0; i < 3; i++) {
    const x = -4.57 + i * 0.86;
    cyl(x, 0.57, -3.08, 0.55, 0.85, 0.55, white);
    orb(x, 1.18, -3.08, 0.42, 0.42, 0.42, [pink, yellow, orange][i]);
  }
  b(-3.23, 2.86, -2.47, 3.87, 0.12, 2.88, "#2544d8");
  b(-3.23, 2.74, -0.97, 4.06, 0.62, 0.26, blue);
  b(-1.36, 1.38, -0.97, 0.15, 2.68, 0.16, blue);
  b(-3.35, 0.56, -1.29, 1.98, 0.85, 0.53, white);
  b(-3.35, 1, -1.29, 2.07, 0.09, 0.62, yellow);
  b(-3.62, 1.14, -1.32, 0.43, 0.28, 0.07, ink, 0, 0, 0.19);
  plant(-4.78, 0.17, -1.45, 0.83);
  // Theatre, ribbed back wall and speaker stacks.
  b(0.93, 0.13, -2.79, 3.78, 0.26, 2.43, ink);
  b(0.93, 0.09, -1.44, 1.41, 0.17, 0.32, "#635951");
  b(0.93, 1.64, -3.86, 3.78, 3.13, 0.2, orange);
  for (const side of [-1, 1]) {
    const x = 0.93 + side * 1.65;
    for (let j = 0; j < 3; j++)
      b(x + 0.11 * (j - 1), 1.72, -3.69, 0.045, 2.88, 0.17, "#ff9260");
    b(x, 0.77, -2.18, 0.38, 1.03, 0.44, ink);
    for (let j = 0; j < 2; j++)
      cyl(
        x,
        0.56 + j * 0.44,
        -1.947,
        0.28,
        0.03,
        0.28,
        "#514645",
        0,
        0,
        quarter,
      );
  }
  b(1.93, 0.68, -2.24, 0.47, 0.89, 0.4, white);
  b(1.93, 1.17, -2.24, 0.56, 0.1, 0.47, ink);
  // Yellow sponsor pavilion.
  b(4.22, 0.06, -2.43, 2.19, 0.12, 3.05, yellow);
  b(4.22, 1.41, -3.79, 2.17, 2.64, 0.32, yellow);
  b(5.2, 1.41, -2.45, 0.17, 2.64, 2.86, yellow);
  for (let j = 0; j < 3; j++)
    b(5.297, 1.4, -2.4 + j * 0.43 - 0.43, 0.05, 1.1, 0.245, ink, 0, 0, -0.36);
  for (let i = 0; i < 3; i++) {
    const z = -3.27 + i * 0.7;
    b(4.9, 0.99, z, 0.38, 1.8, 0.48, white);
    cyl(4.9, 2.13, z, 0.33, 0.51, 0.33, [blue, orange, ink][i]);
  }
  cyl(3.95, 0.53, -1.46, 0.84, 0.82, 0.84, white);
  cyl(3.95, 0.97, -1.46, 0.88, 0.1, 0.88, ink);
  plant(4.95, 0.13, -1.29, 0.65);
  // A black lighting truss, diagonal bracing and luminous stage spots.
  for (const x of [-5.22, 5.22]) {
    for (const dx of [-0.1, 0.1]) b(x + dx, 2.3, -3.75, 0.07, 4.6, 0.09, ink);
    for (let j = 0; j < 14; j++)
      b(
        x,
        0.17 + j * 0.31,
        -3.75,
        0.04,
        0.4,
        0.045,
        ink,
        0,
        j % 2 ? 0.59 : -0.59,
      );
  }
  for (const y of [4.25, 4.62]) b(0, y, -3.75, 10.66, 0.075, 0.12, ink);
  for (let i = 0; i < 30; i++)
    b(
      -5.08 + i * 0.35,
      4.44,
      -3.75,
      0.04,
      0.51,
      0.05,
      ink,
      0,
      i % 2 ? 0.76 : -0.76,
    );
  for (const x of [-4.7, -4.12, -1.85, -1.27, 1.53, 2.11, 4.09, 4.67]) {
    b(x, 4.14, -3.5, 0.22, 0.29, 0.54, ink, 0, 0, 0.54);
    cyl(x, 4, -3.26, 0.2, 0.04, 0.2, "#fff6ae", 0, 0, 1);
  }
  for (const x of [-3.23, 0.04, 3.35]) b(x, 4.3, -3.57, 1.27, 0.82, 0.16, ink);
  // Coffee bar with a striped canopy and a pair of poseur tables.
  b(-4.21, 0.04, 2.32, 2.22, 0.08, 2.8, "#d5ac77");
  b(-4.21, 0.93, 1.16, 2.25, 1.83, 0.16, "#ffc629");
  for (const x of [-5.24, -3.16]) b(x, 0.99, 2.56, 0.076, 1.92, 0.076, ink);
  for (let i = 0; i < 9; i++) {
    const x = -5.32 + 0.275 * i;
    const stripe = i % 2 ? white : orange;
    b(x, 2.05, 1.91, 0.274, 0.11, 1.99, stripe, 0, 0, 0.14);
    b(x, 1.83, 2.89, 0.274, 0.3, 0.08, stripe);
  }
  b(-4.21, 0.45, 2.59, 2.24, 0.89, 0.57, "#ffc043");
  for (let i = 0; i < 12; i++)
    b(-5.21 + 0.18 * i, 0.45, 2.897, 0.047, 0.77, 0.06, "#d48f44");
  b(-4.21, 0.92, 2.56, 2.43, 0.13, 0.75, white);
  for (let i = 0; i < 3; i++)
    cyl(-4.98 + i * 0.23, 1.08, 2.52, 0.15, 0.21, 0.15, i % 2 ? orange : ink);
  b(-3.62, 1.12, 2.5, 0.56, 0.33, 0.32, ink);
  for (const z of [1.58, 3.2]) {
    cyl(-2.26, 0.42, z, 0.1, 0.82, 0.1, ink);
    cyl(-2.26, 0.08, z, 0.4, 0.08, 0.4, ink);
    cyl(-2.26, 0.85, z, 0.86, 0.1, 0.86, white);
    cyl(-2.37, 0.99, z, 0.12, 0.19, 0.12, orange);
  }
  // Display island and stepped sculptural centrepiece.
  b(3.49, 0.06, 2.59, 3.62, 0.12, 2.67, "#c7cfff");
  b(3.89, 1.05, 1.41, 2.88, 1.94, 0.27, blue);
  b(5.2, 1.04, 2.18, 0.23, 1.94, 1.78, blue);
  for (let i = 0; i < 3; i++) {
    const x = 2.38 + i * 0.86;
    cyl(x, 0.51, 2.6, 0.77, 0.84, 0.77, white);
    if (i === 1) box(x, 1.3, 2.6, 0.55, 0.55, 0.55, orange, 0.3, 0.28, 0.15);
    else orb(x, 1.27, 2.6, 0.58, 0.58, 0.58, i === 0 ? yellow : pink);
  }
  plant(4.81, 0.12, 3.27, 1.08);
  plant(-5.02, 0.04, 3.58, 0.92);
  for (const x of [-1.12, 1.22]) {
    for (const z of [2.87, 3.86]) {
      cyl(x, 0.39, z, 0.06, 0.75, 0.06, ink);
      cyl(x, 0.06, z, 0.24, 0.06, 0.24, ink);
      orb(x, 0.78, z, 0.13, 0.13, 0.13, yellow);
    }
    b(x, 0.59, 3.37, 0.047, 0.12, 0.99, ink);
  }
  const group = build();
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg: string,
    fg: string,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = Math.round((512 * h) / w);
    const c = canvas.getContext("2d")!;
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, canvas.height);
    c.fillStyle = fg;
    if (text === "sun") {
      c.translate(256, canvas.height / 2);
      for (let i = 0; i < 16; i++) {
        c.rotate(Math.PI / 8);
        c.fillRect(-15, -173, 30, 173);
      }
      c.fillStyle = ink;
      c.beginPath();
      c.arc(0, 0, 54, 0, Math.PI * 2);
      c.fill();
    } else if (text === "rings") {
      c.strokeStyle = fg;
      c.lineWidth = 17;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(
          116 + i * 70,
          canvas.height / 2,
          90,
          100,
          0.55,
          0,
          2 * Math.PI,
        );
        c.stroke();
      }
    } else {
      c.textBaseline = "middle";
      c.textAlign = "center";
      c.font = "900 " + Math.round(canvas.height * 0.86) + "px Arial";
      c.fillText(text, 256, canvas.height * 0.54, 469);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const card = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    card.position.set(x, y, z);
    group.add(card);
  }
  sign("sun", 0.93, 1.94, -3.73, 2.84, 2.34, orange, white);
  sign("rings", 3.85, 1.15, 1.555, 2.56, 1.58, blue, "#c3d7ff");
  sign("01", -3.23, 4.3, -3.47, 1.23, 0.79, blue, white);
  sign("02", 0.04, 4.3, -3.47, 1.23, 0.79, orange, white);
  sign("03", 3.35, 4.3, -3.47, 1.23, 0.79, yellow, ink);
  sign("STUDIO", -3.23, 2.74, -0.825, 2.63, 0.57, blue, white);
  sign("COFFEE", -4.21, 2.32, 1.95, 1.61, 0.48, ink, white);
  return group;
}

const guests = [
  [-3.26, -1.95, 0, 0.18],
  [-2.25, -1.79, 1, 0.16],
  [0.49, -2.19, 2, 0.26],
  [1.93, -2.63, 3, 0.26],
  [3.86, -2.14, 4, 0.14],
  [-4.1, 1.93, 5, 0.1],
  [-3.94, 3.44, 6, 0, 3.03],
  [-2.65, 2.57, 7, 0, 1.82],
  [-1.83, 2.47, 8, 0, -1.23],
  [1.67, 2.01, 10, 0, 0.86],
  [3.47, 3.61, 11, 0.14, 3.01],
  [-4.67, -0.52, 12, 0.04, 2.57],
  [-3.66, -0.55, 13, 0.04, 3.15],
  [0.32, -0.62, 14, 0.04, 3.1],
  [1.24, -0.69, 15, 0.04, 3.46],
  [4.78, -0.57, 16, 0.04, 3.62],
  [-0.47, 1.61, 17, 0.04, 0],
  [0.65, 3.33, 18, 0.04, 3.14],
  [-2.32, -0.06, 19, 0.04, 1.57],
  [2.54, 0.24, 20, 0.04, -1.57],
];
function Exhibition() {
  const { camera, size } = useThree();
  const model = useMemo(pavilion, []);
  const group = useRef<T.Group>(null);
  const people = useMemo(
    () =>
      guests.map(([x, z, id, y, a = 0]) => {
        const body = person(avatar(id));
        body.position.set(x, y, z);
        body.scale.setScalar(0.43);
        body.rotation.y = a;
        return {
          body,
          legs: [
            body.getObjectByName("leftLeg")!,
            body.getObjectByName("rightLeg")!,
          ],
        };
      }),
    [],
  );
  useEffect(() => {
    const cam = camera as T.OrthographicCamera;
    cam.position.set(8.8, 11.6, 15.3);
    cam.lookAt(0, 1.77, 0);
    cam.zoom = Math.min(size.width / 14.95, size.height / 11.92);
    cam.updateProjectionMatrix();
  }, [size, camera]);
  useEffect(
    () => () => {
      model.traverse((o) => {
        if (o instanceof T.Mesh && o.material instanceof T.MeshBasicMaterial) {
          o.material.map?.dispose();
          o.material.dispose();
          o.geometry.dispose();
        }
        if (o instanceof T.InstancedMesh) o.dispose();
      });
      for (const p of people)
        p.body.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
        });
    },
    [model, people],
  );
  useFrame(({ clock }) => {
    if (still || !group.current) return;
    const t = clock.elapsedTime;
    group.current.rotation.y = Math.sin(t * 0.28) * 0.052;
    people.forEach(({ body, legs }, i) => {
      const [x, z, id, y, angle = 0] = guests[i];
      if (id < 17) {
        body.rotation.y = angle + Math.sin(t * 0.94 + i * 2.21) * 0.21;
        body.rotation.z = 0.021 * Math.sin(t * 1.4 + i);
        return;
      }
      const along = id >= 19,
        period = along ? 9.4 : 6.1;
      const f = ((t + id * 1.25) % period) / period;
      const u = Math.sin(f * Math.PI * 2);
      const stride =
        Math.sin(u * (along ? 21 : 11)) * (f > 0.25 && f < 0.75 ? -1 : 1);
      body.position.set(
        along ? x + u * 1.96 : x,
        y + 0.012 * Math.abs(stride),
        along ? z : 2.46 + u * 1.31,
      );
      body.rotation.y =
        (along ? quarter : 0) + Math.atan2(0.12, Math.cos(f * Math.PI * 2));
      legs[0].rotation.x = stride * 0.49;
      legs[1].rotation.x = -stride * 0.49;
    });
  });
  return (
    <>
      <hemisphereLight args={["#fffdf9", "#ffdecf", 1.74]} />
      <directionalLight
        position={[4, 10, 6]}
        intensity={2.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-normalBias={0.018}
        shadow-bias={-0.0002}
      />
      <directionalLight
        position={[-6, 5, -4]}
        color="#ffe8cb"
        intensity={0.9}
      />
      <group ref={group}>
        <primitive object={model} />
        {people.map(({ body }, i) => (
          <primitive key={i} object={body} />
        ))}
      </group>
      <mesh receiveShadow position={[0, -0.5, 0]} rotation-x={-quarter}>
        <planeGeometry args={[25, 25]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
    </>
  );
}
export function Expo({ low }: { low: boolean }) {
  return webgl ? (
    <Canvas
      orthographic
      dpr={low ? 1 : [1, 1.65]}
      shadows={!low}
      frameloop={still ? "demand" : "always"}
      gl={{ antialias: true }}
    >
      <Exhibition />
    </Canvas>
  ) : (
    <SeasonArt season="Spring" />
  );
}
