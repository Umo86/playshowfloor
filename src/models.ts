import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { colours, hair, skin } from "./data/config";
const cube = new RoundedBoxGeometry(1, 1, 1, 1, 0.09),
  ball = new T.SphereGeometry(0.5, 12, 9),
  tube = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  flat = new T.BoxGeometry();
const paint = new T.MeshStandardMaterial({ roughness: 0.85 });
type Part = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number,
  number,
  number,
];
export function kit() {
  const parts: Part[][] = [[], [], [], []];
  function draw(i: number) {
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: string,
      ry = 0,
      rz = 0,
      rx = 0,
    ) => parts[i].push([x, y, z, w, h, d, c, ry, rz, rx]);
  }
  const box = draw(0),
    orb = draw(1),
    cyl = draw(2),
    block = draw(3);
  function build() {
    const node = new T.Group(),
      o = new T.Object3D();
    parts.forEach((ps, i) => {
      if (!ps.length) return;
      const m = new T.InstancedMesh(
        [cube, ball, tube, flat][i],
        paint,
        ps.length,
      );
      ps.forEach(([x, y, z, w, h, d, c, ry, rz, rx], j) => {
        o.position.set(x, y, z);
        o.rotation.set(rx, ry, rz);
        o.scale.set(w, h, d);
        o.updateMatrix();
        m.setMatrixAt(j, o.matrix);
        m.setColorAt(j, new T.Color(c));
      });
      m.castShadow = true;
      m.receiveShadow = true;
      node.add(m);
    });
    return node;
  }
  function plant(x: number, y: number, z: number, s = 1) {
    cyl(x, y + 0.22 * s, z, 0.55 * s, 0.44 * s, 0.55 * s, "#d9714e");
    cyl(x, y + 0.42 * s, z, 0.62 * s, 0.1 * s, 0.62 * s, "#f49b6b");
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      orb(
        x + Math.cos(a) * s * 0.22,
        y + s * (0.72 + (i % 3) * 0.12),
        z + Math.sin(a) * s * 0.22,
        0.26 * s,
        0.86 * s,
        0.22 * s,
        ["#40835d", "#7eb44c", "#21674c"][i % 3],
        -a,
        Math.cos(a) * -0.65,
        Math.sin(a) * 0.65,
      );
    }
  }
  return { box, orb, cyl, block, plant, build };
}
const wood = "#d8975f",
  cream = "#fff1ce",
  dark = "#233d42",
  white = "#fffdf1",
  teal = "#293d9c";
// Front hemisphere with planar UVs keeps the features in proportion as the
// figurine turns. Its back and rim stay solid, even in profile.
const enamel = new T.SphereGeometry(0.5, 48, 32, 0, Math.PI);
const pos = enamel.attributes.position;
for (let i = 0; i < pos.count; i++)
  enamel.attributes.uv.setXY(i, 0.5 + pos.getX(i), 0.5 + pos.getY(i));
function cameo(texture: T.Texture, locks: string) {
  const { orb, build } = kit();
  orb(0, 0.01, -0.055, 1, 1.07, 0.75, locks);
  orb(0, 0, 0.09, 1.045, 1.1, 0.57, "#fff5da");
  const node = build();
  const print = new T.Mesh(
    enamel,
    new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.78,
      emissiveMap: texture,
      emissive: "#ffffff",
      emissiveIntensity: 0.29,
    }),
  );
  print.position.z = 0.168;
  print.name = "facePrint";
  print.scale.set(0.986, 1.035, 0.54);
  node.add(print);
  return node;
}
export function person(
  a: number[],
  dep = -1,
  selected = false,
  sad = false,
  photo?: T.Texture,
) {
  const { box, orb, cyl, build } = kit(),
    face = skin[a[1]],
    locks = hair[a[2]],
    top = dep === 2 ? "#ffd028" : colours[a[5]],
    w = [0.54, 0.66, 0.48][a[0]],
    chair = a[11] === 2;
  const legs = [kit(), kit()];
  const arms: T.Group[] = [];
  for (const i of [-1, 1]) {
    const leg = legs[i < 0 ? 0 : 1];
    leg.box(
      i * 0.16,
      -0.22,
      chair ? 0.16 : 0,
      0.224,
      0.48,
      0.25,
      "#244459",
      0,
      0,
      chair ? 1 : 0,
    );
    leg.box(
      i * 0.16,
      -0.41,
      chair ? 0.38 : 0.06,
      0.26,
      0.2,
      0.4,
      dep === 2 ? "#422f29" : "#293238",
    );
    const arm = kit();
    arm.orb(0, -0.115, 0, 0.214, 0.392, 0.294, top);
    arm.cyl(0, -0.216, 0, 0.198, 0.09, 0.25, dep === 2 ? white : top);
    arm.orb(0, -0.345, 0.03, 0.169, 0.265, 0.185, face);
    arm.orb(0, -0.446, 0.073, 0.197, 0.202, 0.206, face);
    if (i > 0 && dep === 0) {
      arm.box(0, -0.354, 0.172, 0.17, 0.292, 0.052, dark, 0, 0, -0.1);
      arm.box(0, -0.34, 0.202, 0.125, 0.214, 0.02, "#7a9fa8", 0, 0, -0.1);
    }
    const joint = arm.build();
    joint.name = i < 0 ? "leftArm" : "rightArm";
    joint.position.set(i * w * 0.54, 0.974, 0.016);
    joint.rotation.z = i * 0.115;
    arms.push(joint);
    if (chair) {
      cyl(i * 0.46, 0.36, 0, 0.69, 0.11, 0.69, dark, 0, 1.57);
      cyl(i * 0.49, 0.36, 0, 0.46, 0.075, 0.46, teal, 0, 1.57);
    }
  }
  if (chair) box(0, 0.55, -0.22, 0.88, 0.7, 0.14, dark);
  if (a[11] === 1) box(-0.42, 0.34, 0.19, 0.065, 0.67, 0.07, dark);
  box(0, 0.78, 0, w, 0.64, 0.4, top);
  orb(0, 1.03, 0, w * 1.01, 0.2, 0.39, top);
  for (const i of [-1, 1]) {
    box(i * 0.123, 1.004, 0.205, 0.156, 0.09, 0.022, cream, 0, i * 0.46);
    box(i * w * 0.29, 0.638, 0.204, 0.12, 0.03, 0.02, dep === 2 ? dark : cream);
  }
  if (dep === 2)
    for (const y of [0.63, 0.85]) box(0, y, 0, w + 0.02, 0.087, 0.416, white);
  for (const i of [-1, 1])
    box(
      i * 0.08,
      0.965,
      0.211,
      0.038,
      0.31,
      0.035,
      selected ? "#ffe800" : colours[a[8]],
      0,
      i * 0.48,
    );
  box(0, 0.77, 0.23, 0.18, 0.19, 0.035, white);
  box(0, 0.81, 0.25, 0.14, 0.04, 0.02, teal);
  const head = new T.Group();
  head.name = "head";
  head.position.y = 1.444;
  head.rotation.x = -0.18;
  if (photo) head.add(cameo(photo, locks));
  else {
    const { orb, box, cyl, build } = kit();
    orb(0, 1.44, 0, 0.942, 0.9, 0.82, face);
    orb(0, 1.376, 0.076, 0.908, 0.78, 0.69, face);
    for (const i of [-1, 1]) {
      orb(i * 0.4, 1.4, 0.02, 0.16, 0.2, 0.16, face);
      orb(i * 0.165, 1.46, 0.403, 0.084, 0.123, 0.052, "#221e21");
      orb(i * 0.21, 1.36, 0.38, 0.126, 0.06, 0.022, "#e4876d");
      if (a[6]) {
        cyl(i * 0.163, 1.46, 0.421, 0.25, 0.018, 0.25, dark, 0, 0, 1.57);
        cyl(i * 0.163, 1.46, 0.432, 0.19, 0.018, 0.19, face, 0, 0, 1.57);
        orb(i * 0.163, 1.46, 0.455, 0.072, 0.1, 0.02, dark);
      }
      orb(
        i * 0.164 - 0.011,
        1.483,
        a[6] ? 0.464 : 0.427,
        0.024,
        0.027,
        0.014,
        "#fffaee",
      );
      orb(
        i * 0.162,
        1.555,
        0.394,
        0.117,
        0.029,
        0.032,
        locks,
        0,
        i * (sad ? 0.23 : -0.06),
      );
      if (a[4] === 2)
        for (let j = 0; j < 3; j++)
          orb(i * (0.15 + j * 0.04), 1.36, 0.401, 0.02, 0.02, 0.02, locks);
      box(
        0.043 * i,
        1.292,
        0.412,
        0.1,
        0.023,
        0.02,
        "#663b31",
        0,
        i * (sad ? -0.3 : a[4] === 1 ? 0 : 0.32),
      );
    }
    if (a[6]) box(0, 1.47, 0.444, 0.1, 0.03, 0.023, dark);
    if (a[3] !== 3 || a[7]) {
      const h = a[7] === 1 ? top : locks;
      orb(0, 1.77, -0.07, 0.98, 0.56, 0.9, h);
      orb(0, 1.53, -0.21, 0.954, 0.746, 0.647, h);
      if (a[3] === 1) orb(0.08, 1.99, -0.16, 0.46, 0.43, 0.44, h);
      if (a[3] === 2)
        for (let i = 0; i < 10; i++)
          orb(
            Math.cos(i * 0.63) * 0.36,
            1.77,
            Math.sin(i * 0.63) * 0.32,
            0.32,
            0.34,
            0.34,
            h,
          );
      else orb(-0.125, 1.768, 0.295, 0.68, 0.246, 0.3, h, 0, 0.18);
      if (a[7] === 1) {
        for (const i of [-1, 1]) orb(i * 0.379, 1.42, 0, 0.22, 0.76, 0.76, top);
        orb(0, 1.13, -0.06, 0.96, 0.32, 0.76, top);
      }
      if (a[7] > 1) {
        cyl(0, 1.82, 0, 0.98, 0.2, 0.98, top);
        if (a[7] === 2) box(0, 1.78, 0.4, 0.8, 0.07, 0.47, top);
        else orb(0, 2, 0, 0.68, 0.36, 0.68, top);
      }
    }
    const sculpt = build();
    sculpt.position.y = -1.44;
    head.add(sculpt);
  }
  if (dep === 1) {
    box(0, 0.7, 0.34, 0.72, 0.44, 0.056, "#648d9a");
    for (let i = 0; i < 3; i++)
      orb(
        -0.2 + i * 0.18,
        0.65 + (i % 2) * 0.12,
        0.38,
        0.1,
        0.1,
        0.02,
        colours[i + 1],
      );
  }
  const group = build();
  group.add(head, ...arms);
  legs.forEach((kit, i) => {
    const leg = kit.build();
    leg.position.y = 0.52;
    leg.name = i ? "rightLeg" : "leftLeg";
    group.add(leg);
  });
  if (selected) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.56, 0.62, 48),
      new T.MeshBasicMaterial({ color: 0xffe127, side: T.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    group.add(ring);
  }
  return group;
}
export function avatar(i: number) {
  return [
    i % 3,
    (i * 3 + 1) % 5,
    i % 5,
    i % 4,
    i % 3,
    [2, 3, 5, 0, 7, 4, 1][i % 7],
    +(i % 4 === 1),
    i % 9 === 6 ? 1 : 0,
    1,
    0,
    1,
    0,
  ];
}
export function office(up: number[], home: boolean) {
  const { box, orb, cyl, block, plant, build } = kit();
  block(0, -0.31, 0, 12.4, 0.5, 9.4, "#313456");
  block(0, -0.1, 0, 12.25, 0.18, 9.25, "#ffdfaf");
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 3; j++)
      block(
        i * 0.5 - 5.75,
        0,
        j * 3 - 3,
        0.49,
        0.055,
        2.98,
        ["#edbd87", "#e8b581", "#f3c991", "#efc18a"][(i * 7 + j) % 4],
      );
  block(0, 1.87, -4.55, 12.3, 3.85, 0.22, "#ffeac2");
  block(-6.04, 1.87, 0, 0.22, 3.85, 9.3, "#abb7f3");
  block(-6.05, 3.84, 0, 0.28, 0.11, 9.4, cream);
  block(0, 3.84, -4.55, 12.33, 0.11, 0.26, cream);
  for (const z of [-2.38, 1.72]) {
    box(-5.9, 2.23, z, 0.12, 2.48, 3.55, cream);
    block(-5.82, 2.24, z, 0.08, 2.22, 3.34, "#a8dded");
    for (const a of [-1, 0, 1])
      block(-5.74, 2.25, z + a, 0.095, 2.25, 0.075, white);
    block(-5.73, 2.4, z, 0.1, 0.075, 3.4, white);
    box(-5.73, 1.06, z, 0.5, 0.14, 3.73, cream);
    plant(-5.58, 1.14, z + 0.9, 0.43);
  }
  box(-2.8, 2.44, -4.35, 4.42, 2.06, 0.16, wood);
  block(-2.8, 2.45, -4.24, 4.16, 1.83, 0.08, cream);
  for (let i = 0; i < 18; i++)
    box(
      -4.46 + (i % 6) * 0.65,
      1.89 + Math.floor(i / 6) * 0.54,
      -4.16,
      0.44,
      0.36,
      0.025,
      ["#ffac2c", "#ff5626", "#6086ea", "#fbd55a"][i % 4],
      0,
      Math.sin(i) * 0.15,
    );
  for (let i = 0; i < 3; i++) {
    const x = 0.35 + i * 0.69;
    box(x, 2.6, -4.33, 0.53, 0.8, 0.09, dark);
    box(x, 2.6, -4.26, 0.44, 0.71, 0.06, [teal, "#db5a42", "#eb9d28"][i]);
    orb(x, 2.66, -4.2, 0.31, 0.31, 0.03, cream);
  }
  cyl(4.48, 2.75, -4.28, 0.98, 0.13, 0.98, dark, 0, 0, Math.PI / 2);
  cyl(4.48, 2.75, -4.19, 0.85, 0.09, 0.85, white, 0, 0, Math.PI / 2);
  box(4.48, 2.91, -4.11, 0.045, 0.34, 0.052, dark);
  box(4.61, 2.75, -4.11, 0.28, 0.045, 0.052, dark);
  box(3.3, 0.54, -3.77, 4.07, 1.04, 1, teal);
  box(3.3, 1.1, -3.77, 4.23, 0.14, 1.1, cream);
  for (let i = 0; i < 4; i++) {
    box(1.8 + i, 0.56, -3.255, 0.95, 0.92, 0.055, "#3046bd");
    box(1.8 + i, 0.89, -3.21, 0.3, 0.05, 0.06, cream);
  }
  box(4.23, 1.54, -3.72, 0.84, 0.8, 0.72, dark);
  box(
    4.23,
    1.62,
    -3.31,
    0.64,
    0.3,
    0.1,
    up.includes(1) ? "#f95a38" : "#8fa3a7",
  );
  cyl(4.23, 1.31, -3.26, 0.23, 0.28, 0.23, white);
  plant(1.73, 1.18, -3.66, 0.7);
  for (let i = 0; i < 6; i++)
    box(
      -5 + i * 0.43,
      0.51,
      -3.58,
      0.42,
      0.95,
      0.75,
      [teal, cream, wood][i % 3],
    );
  for (let i = 0; i < 2; i++)
    box(-3.91, 0.04 + i * 1.01, -3.6, 3, 0.13, 1, wood);
  plant(-5, 1.15, -3.66, 0.8);
  function desk(x: number, z: number) {
    box(x, 0.85, z, 2.35, 0.14, 1.02, "#ffc888");
    for (const a of [-1, 1])
      box(x + a * 0.91, 0.44, z, 0.14, 0.86, 0.78, white);
    box(x, 0.988, z, 0.41, 0.09, 0.29, dark);
    box(x, 1.21, z, 0.09, 0.52, 0.08, dark);
    box(x, 1.43, z, 1.1, 0.69, 0.09, dark);
    block(x, 1.43, z + 0.051, 0.99, 0.57, 0.02, "#5c76c1");
    for (let i = 0; i < 4; i++)
      block(
        x - 0.18,
        1.28 + i * 0.1,
        z + 0.07,
        0.46 - i * 0.04,
        0.04,
        0.02,
        cream,
      );
    box(x, 0.95, z + 0.32, 0.73, 0.049, 0.24, white);
    cyl(x + 0.78, 1.06, z + 0.22, 0.19, 0.28, 0.19, "#ea6841");
    plant(x - 0.88, 0.93, z - 0.14, 0.39);
  }
  box(-1, 0.043, 0.45, 6.25, 0.028, 5.08, "#3145af");
  box(-1, 0.06, 0.45, 6.03, 0.02, 4.85, "#6d85df");
  desk(-2.62, -1.31);
  desk(0.1, -1.31);
  if (!home) {
    desk(-2.62, 1.31);
    desk(0.1, 1.31);
  }
  if (up.includes(0)) desk(3.72, -1.2);
  if (up.includes(5)) box(-2.8, 3.56, -4.18, 4.16, 0.18, 0.08, teal);
  if (up.includes(2)) {
    cyl(3.64, 0.87, 0.44, 2, 0.14, 2, wood);
    cyl(3.64, 0.44, 0.44, 0.33, 0.85, 0.33, dark);
  }
  if (up.includes(4) || home) {
    box(4.95, 0.56, 1.04, 0.35, 1.1, 2.85, "#cf5a36");
    for (let i = 0; i < 3; i++) {
      box(4.41, 0.37, i, 0.98, 0.57, 0.94, "#f4874b");
      box(4.78, 0.91, i, 0.38, 0.74, 0.94, "#ea7039", 0, 0, 0.02);
    }
    for (const z of [-0.53, 2.55])
      box(4.54, 0.54, z, 1.31, 0.88, 0.26, "#fc9756");
  }
  plant(-5.14, 0.04, 3.46, 1.3);
  plant(5.19, 0.04, 3.52, 1.07);
  if (up.includes(3))
    for (let i = 0; i < 3; i++) plant(-5, 0.04, -1 + i * 1.42, 0.82);
  for (let i = 0; i < 3; i++) {
    const x = 2.68 + (i % 2) * 0.9,
      y = 0.39 + Math.floor(i / 2) * 0.74;
    box(x, y, 3.67, 0.87, 0.72, 0.76, "#ce935b");
    box(x, y, 3.67, 0.18, 0.74, 0.79, "#f4ce87");
    box(x + 0.18, y, 4.07, 0.28, 0.2, 0.02, white);
  }
  return build();
}
