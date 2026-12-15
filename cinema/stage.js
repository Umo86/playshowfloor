import * as T from "/node_modules/three/build/three.module.js";
const W = 1600,
  H = 900,
  pi = Math.PI,
  tau = pi * 2,
  { sin, cos, abs, exp, sqrt, max, min } = Math,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  bell = (n, w) => exp(-((n / w) ** 2));
const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(W, H);
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(23, W / H, 1, 15000);
function canvas(w, h) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a.getContext("2d");
}
const final = canvas(W, H);
document.body.append(final.canvas);
const img = await new T.TextureLoader().loadAsync("/docs/ShowFloor/menu.png");
img.colorSpace = T.SRGBColorSpace;
img.anisotropy = 4;
function mat(color, options = {}) {
  return new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...options });
}
const printed = mat(0xffffff, { map: img });
function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function mesh(g, geo, m, x = 0, y = 0, z = 0) {
  let b = new T.Mesh(geo, typeof m === "object" ? m : mat(m));
  b.position.set(x, y, z);
  g.add(b);
  return b;
}
function box(g, x, y, z, w, h, d, m) {
  return mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z);
}
function orb(g, x, y, z, a, b, c, m) {
  let o = mesh(g, new T.SphereGeometry(1, 36, 20), m, x, y, z);
  o.scale.set(a, b, c);
  return o;
}
function tex(ctx) {
  let t = new T.CanvasTexture(ctx.canvas);
  t.colorSpace = T.SRGBColorSpace;
  return mat(0xffffff, { map: t });
}
function track(rows, y) {
  let j = 0;
  while (j < rows.length - 2 && rows[j + 1][0] < y) j++;
  let a = rows[j],
    b = rows[j + 1],
    p = clamp((y - a[0]) / (b[0] - a[0]));
  return a.map((v, i) => v + (b[i] - v) * p);
}
// Build anatomical cross sections. Coordinates are landmark locations on the source colour atlas.
function surface(g, cols, rows, point, material = printed) {
  let a = [],
    uv = [],
    indices = [],
    info = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      let [x, y, z, u, v, extra] = point(i / cols, j / rows);
      a.push(x, y, z);
      uv.push(u / img.image.width, 1 - v / img.image.height);
      info.push(extra);
      let k = j * (cols + 1) + i;
      if (i && j)
        indices.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
    }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(a, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  let o = mesh(g, geo, material);
  o.frustumCulled = false;
  return { o, info, base: a, attr: geo.attributes.position };
}
function actor(j) {
  const atlasX = j ? 1068 : 678,
    eye = j ? 209 : 171,
    lip = j ? 273 : 226,
    lipW = j ? 26 : 32;
  const body = group(scene, j ? 206 : -214, j ? -12 : 9, j ? 0 : -25),
    head = group(body, 0, 0, 0);
  let headshape = j
    ? [
        [75, 1014, 1105, 25],
        [78, 1002, 1115, 45],
        [84, 996, 1121, 62],
        [90, 990, 1131, 72],
        [110, 987, 1134, 87],
        [126, 985, 1141, 90],
        [143, 973, 1153, 95],
        [157, 962, 1160, 95],
        [176, 955, 1168, 94],
        [192, 945, 1174, 95],
        [210, 930, 1181, 95],
        [216, 928, 1182, 95],
        [242, 933, 1182, 92],
        [260, 920, 1190, 89],
        [283, 925, 1193, 85],
        [309, 932, 1180, 78],
        [325, 947, 1176, 68],
        [338, 973, 1156, 52],
        [344, 995, 1130, 44],
      ]
    : [
        [56, 665, 686, 8],
        [61, 648, 702, 33],
        [72, 628, 722, 54],
        [88, 613, 743, 72],
        [110, 607, 750, 84],
        [145, 608, 750, 85],
        [166, 609, 751, 85],
        [170, 599, 757, 84],
        [186, 599, 757, 83],
        [207, 604, 751, 82],
        [217, 614, 742, 83],
        [243, 622, 733, 73],
        [265, 638, 715, 60],
        [280, 662, 693, 45],
        [283, 671, 688, 36],
      ];
  // Open contours beneath the hair and shape the jaw separately from the curled ends.
  const parts = [];
  function face(u, y) {
    let [, l, r, d] = track(headshape, y),
      x = (l + r) / 2 - ((r - l) / 2) * cos(pi * u),
      a = x - atlasX;
    let side = sin(pi * u),
      nose =
        bell(a, 13) * bell(y - eye - 32, 17) * 24 +
        bell(a, 9) * bell(y - eye - 12, 20) * 10;
    let plane =
      d * Math.pow(max(0, side), 0.74) +
      nose +
      bell(a, 38) * bell(y - lip, 26) * 8 +
      bell(abs(a) - 37, 18) * bell(y - eye - 21, 16) * 5 -
      bell(abs(a) - 32, 20) * bell(y - eye, 12) * 4;
    if (j && y > 260) {
      let jaw = track(
        [
          [260, 61],
          [286, 48],
          [304, 29],
          [314, 12],
          [316, 0],
        ],
        y,
      )[1];
      plane -= smooth((abs(a) - jaw) / 12) * 22 * smooth((y - 260) / 35);
    }
    return [a, eye - y, plane, x, y];
  }
  for (let lower of [false, true]) {
    let p = surface(head, 148, lower ? 45 : 98, (u, v) => {
      let stop = lower ? headshape.at(-1)[0] : headshape[0][0];
      let y = lip + (stop - lip) * (lower ? v : 1 - v);
      let a = face(u, y)[0],
        arch = (j ? 2.5 : 4.7) * clamp((a / lipW) ** 2) - 0.45;
      let pt = face(u, y - arch * bell(y - lip, 14)),
        x = pt[0];
      let mouth = clamp(1 - (x / lipW) ** 2),
        jaw = bell(x, 46) * bell(y - lip - 26, 33);
      return [
        ...pt,
        [
          lower,
          mouth,
          jaw * smooth(abs(y - lip) / 17),
          bell(y - lip, 19),
          bell(abs(x) - 32, 17) * bell(y - eye + 13, 9),
          x,
          y,
        ],
      ];
    });
    parts.push(p);
  }
  // Curved mouth cavity, teeth and tongue. The lip rings split to reveal these when speaking.
  const inner = [];
  for (let [from, to, col] of [
    [0, 0.23, 0xffe6ce],
    [0.23, 0.25, 0xe09886],
    [0.25, 0.8, 0x310e22],
    [0.8, 1, 0x993947],
  ]) {
    const strip = surface(head, 148, 1, (u, v) => [0, 0, 0, 0, 0], mat(col));
    inner.push({ from, to, strip });
  }
  let lids = [];
  if (j)
    for (let sign of [-1, 1]) {
      let lid = group(head, sign * 31, 0, 95);
      let patch = surface(lid, 24, 6, (u, v) => {
        let x = (u - 0.5) * 33,
          f = sin(u * pi);
        return [
          x,
          (1 - v) * f * 15 + 6 * (1 - f),
          2 - abs(x) * 0.13,
          atlasX + sign * 31 + x,
          eye + 9 + v * 3,
        ];
      });
      let lash = orb(lid, 0, 0, 2.3, 16, 1, 1, 0x401425);
      lids.push({ lid, lash, patch });
    }
  let torso = j
    ? [
        [294, 1028, 1105],
        [322, 1024, 1111],
        [349, 1013, 1120],
        [373, 974, 1170],
        [400, 895, 1208],
        [438, 885, 1220],
        [490, 870, 1237],
        [550, 863, 1245],
        [612, 873, 1248],
        [685, 867, 1251],
        [730, 859, 1253],
        [790, 855, 1262],
      ]
    : [
        [242, 625, 731],
        [271, 620, 735],
        [297, 602, 750],
        [317, 559, 779],
        [345, 515, 838],
        [373, 466, 881],
        [412, 440, 888],
        [484, 429, 866],
        [554, 419, 861],
        [600, 403, 861],
        [659, 396, 856],
        [718, 436, 852],
        [774, 485, 844],
      ];
  let chest = surface(body, 78, 90, (u, v) => {
    let y = torso[0][0] + v * (torso.at(-1)[0] - torso[0][0]),
      [, l, r] = track(torso, y),
      x = (l + r) / 2 - ((r - l) * cos(pi * u)) / 2;
    return [
      x - atlasX,
      eye - y,
      -20 + sin(pi * u) * (62 + 65 * smooth((y - 300) / 200)),
      x,
      y,
    ];
  });
  let radio;
  if (j) {
    radio = group(body, 182, -298, 72);
    let hand = [
      [227, 1241, 1247],
      [239, 1239, 1248],
      [311, 1231, 1240],
      [315, 1208, 1240],
      [336, 1203, 1254],
      [361, 1193, 1261],
      [378, 1182, 1266],
      [387, 1193, 1261],
      [400, 1179, 1261],
      [416, 1192, 1260],
      [440, 1185, 1257],
      [454, 1206, 1253],
      [504, 1214, 1269],
      [539, 1211, 1270],
      [603, 1207, 1295],
      [665, 1204, 1298],
      [706, 1194, 1281],
    ];
    surface(radio, 52, 148, (u, v) => {
      let y = 227 + 479 * v,
        [, l, r] = track(hand, y),
        x = (r + l) / 2 - (cos(u * pi) * (r - l)) / 2;
      return [x - 1250, 507 - y, sin(u * pi) * (r - l) * 0.47, x, y];
    });
  }
  return (t, open, round, accent) => {
    const time = t + (j ? 0 : 3),
      breath = sin(3.2 * time),
      nod = sin(time * 6.4) * accent;
    body.position.y = (j ? -12 : 9) + breath * 2.9;
    body.position.x =
      (j ? 206 : -214) +
      (t >= 1.02 && t < 2.48 && !j
        ? -320
        : t >= 2.48 && t < 4.6 && j
          ? 315
          : 0) +
      sin(time * 1.6) * 4;
    head.rotation.y = 0.035 * sin(time * 2.7) + 0.025 * sin(time * 4.1);
    head.rotation.x = nod * 0.048 + 0.022 * cos(time * 3) - 0.03 * accent;
    head.position.y = nod * 2.8 + sin(time * 4) * 1.4;
    head.position.z = accent * 10;
    if (radio) radio.rotation.z = 0.046 * sin(time * 3) + 0.08 * accent;
    const gap = 12.8 * open,
      shift = 2.3 * accent;
    for (let { attr, info, base } of parts) {
      for (let k = 0; k < info.length; k++) {
        let [below, m, jaw, near, brow, x, y] = info[k],
          pull = below ? -0.78 : 0.22;
        attr.setXYZ(
          k,
          base[k * 3] - x * 0.26 * round * near * m,
          base[k * 3 + 1] +
            (pull * gap * near * m -
              (below ? 0.33 : 0) * gap * jaw * (1 - near * m) +
              shift * near * bell(abs(x) - lipW, 10) +
              brow * accent * 2.5),
          base[k * 3 + 2] + m * round * near * 3 - (below ? open * jaw * 2 : 0),
        );
      }
      attr.needsUpdate = true;
    }
    for (let { from, to, strip } of inner) {
      let x = parts[0].attr.array,
        y = parts[1].attr.array,
        a = strip.attr.array;
      for (let k = 0; k < 149; k++) {
        let start = 3 * k,
          offset = x.length - 447 + start;
        for (let n = 0; n < 3; n++) {
          let v = x[offset + n],
            delta = y[start + n] - v;
          a[start + n] = v + from * delta;
          a[start + n + 447] = v + to * delta;
        }
      }
      strip.attr.needsUpdate = true;
    }
    for (let { lid, lash, patch } of lids) {
      let blink =
        bell(t - 2.28, 0.068) + bell(t - 4.1, 0.082) + bell(t - 6.15, 0.073);
      lid.visible = blink > 0.19;
      lid.position.y = 7 - 14 * blink;
      patch.o.scale.y = blink;
      lash.scale.y = 0.8 * blink;
    }
  };
}
let seed = 10;
function rand() {
  return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function waterfront() {
  let c = canvas(2800, 1500),
    grad = c.createLinearGradient(0, 0, 0, 1500);
  for (let [y, col] of [
    [0, "#613678"],
    [0.32, "#cd5494"],
    [0.53, "#ff9777"],
    [0.61, "#ffcd83"],
    [0.615, "#eb8b8f"],
    [1, "#512453"],
  ])
    grad.addColorStop(y, col);
  c.fillStyle = grad;
  c.fillRect(0, 0, 2800, 1500);
  for (let i = 0; i < 150; i++) {
    c.fillStyle = rand() < 0.5 ? "#f8a09341" : "#a0408840";
    c.beginPath();
    c.ellipse(
      rand() * 2800,
      rand() * 770,
      20 + rand() * 250,
      1 + rand() * 17,
      0,
      0,
      tau,
    );
    c.fill();
  }
  c.shadowColor = "#ffcd62";
  c.shadowBlur = 100;
  c.fillStyle = "#fff6b7";
  c.beginPath();
  c.arc(1360, 748, 92, 0, tau);
  c.fill();
  c.shadowBlur = 0;
  for (let j = 0; j < 2; j++)
    for (let x = 0; x < 2800;) {
      let w = 20 + rand() * 102,
        h = rand() ** 2 * 380 + 22;
      if (abs(x - 1350) < 260) h *= 0.16;
      let b = 914 + j * 30;
      c.fillStyle = j ? "#5a3263" : "#a45987";
      c.fillRect(x, b - h, w, h);
      c.fillStyle = "#f59884";
      c.fillRect(x, b - h, w * 0.08, h);
      for (let y = b - h + 7; y < b - 7; y += 12)
        for (let i = 8; i < w - 5; i += 10) {
          c.fillStyle = rand() < 0.4 ? "#ffd78b" : "#773352";
          c.fillRect(x + i, y, 6, 5);
        }
      x += w + rand() * 10;
    }
  for (let i = 0; i < 2600; i++) {
    let x = rand() * 2800,
      y = 950 + rand() * 550;
    c.fillStyle =
      abs(x - 1350) < rand() * 160
        ? "#ffc086"
        : rand() < 0.5
          ? "#6d47847a"
          : "#fcababaa";
    c.fillRect(x, y, rand() * 100, rand() * 4);
  }
  for (let x of [250, 480, 805, 1920, 2230, 2570]) {
    let y = 370 + rand() * 250;
    c.strokeStyle = "#391d48";
    c.lineWidth = 27;
    c.beginPath();
    c.moveTo(x + 80, 1520);
    c.quadraticCurveTo(x - 90, 920, x, y);
    c.stroke();
    for (let i = 0; i < 17; i++) {
      let ang = rand() * tau,
        dx = cos(ang) * (140 + rand() * 170),
        dy = sin(ang) * 146;
      c.strokeStyle = i % 3 === 0 ? "#622751" : "#411b46";
      c.lineWidth = 6;
      for (let j = 0; j < 35; j++) {
        let s = j / 35,
          b = x + dx * s,
          a = y + dy * s - 330 * s * (1 - s);
        c.beginPath();
        c.moveTo(b, a);
        c.lineTo(b + dx * 0.13, a + rand() * 32 + 54 * sin(pi * s));
        c.stroke();
      }
    }
  }
  const soft = canvas(2800, 1500);
  soft.filter = "blur(5px)";
  soft.drawImage(c.canvas, 0, 0);
  mesh(scene, new T.PlaneGeometry(4400, 2357), tex(soft), 0, -82, -2100);
}
waterfront();
for (let x = -2070; x <= 2300; x += 460) {
  box(scene, x, 0, -1060, 16, 1900, 20, 0x602c54);
  box(scene, x + 8, 0, -1048, 4, 1900, 18, 0xf6968c);
}
for (let y of [-520, -265, 259, 294, 330])
  box(scene, 0, y, -980, 4600, 9, 18, 0x482348);
for (let i = -34; i <= 34; i++) {
  let z = -930,
    h = box(scene, i * 68, 295, z, 6, 98, 9, 0x492244);
  h.rotation.z = ((i % 2 ? 1 : -1) * pi) / 4;
  if (i % 2 === 0) {
    box(scene, i * 68, 250, z, 52, 36, 48, 0x201429);
    orb(scene, i * 68, 232, z + 26, 16, 7, 12, 0xffdda2);
  }
}
let lights = [];
for (let i = 0; i < 190; i++) {
  let x = rand() * 3300 - 1650,
    y = rand() * 440 - 490,
    z = rand() * 500 - 1190;
  let r = rand() * 9 + 3;
  let c = [0xffde85, 0xfa6192, 0xfff4d0, 0x75f5e1][i % 4];
  let b = orb(
    scene,
    x,
    y,
    z,
    r,
    r,
    2,
    mat(c, { transparent: true, opacity: 0.75 }),
  );
  lights.push(b);
}
for (let x of [-635, 664]) {
  let c = canvas(480, 900),
    gr = c.createLinearGradient(0, 0, 25, 900);
  gr.addColorStop(0, "#441638");
  gr.addColorStop(1, "#d70855");
  c.fillStyle = gr;
  c.fillRect(0, 0, 480, 900);
  c.textAlign = "center";
  c.fillStyle = "#fff2c7";
  c.font = "151px Impact";
  c.fillText("SHOW", 240, 365);
  c.fillText("FLOOR", 240, 499);
  c.fillStyle = "#4de7d3";
  c.fillRect(47, 526, 386, 15);
  c.font = "58px Impact";
  c.fillText("SUNSET QUAY", 240, 617);
  mesh(scene, new T.PlaneGeometry(251, 525), tex(c), x, 45, -690);
}
let doors = [];
for (let sign of [-1, 1]) {
  let door = group(scene, 0, 0, 600);
  doors.push(door);
  box(door, sign * 450, 0, 0, 900, 1400, 32, 0x2e152f);
  box(door, 0, 0, 22, 5, 1400, 12, 0xffcbab);
  box(door, sign * 15, 0, 22, 7, 1400, 10, 0xfe2466);
}
let julie = actor(true),
  marcus = actor(false);
const times = [0.72, 2.21, 4.41];
const lines = [
  "Hey, what kept you.",
  "We have been waiting for you boss.",
  "We have a event to play.",
];
let takes = await Promise.all(
  [0, 1, 2].map(
    async (i) =>
      new Float32Array(
        await (await fetch("/cinema/take" + i + ".wav")).arrayBuffer(),
        44,
      ),
  ),
);
function volume(i, t) {
  let a = takes[i],
    v = 0,
    n = Math.round((t - times[i] + 0.028) * 24000);
  if (n < 0 || n >= a.length) return 0;
  for (let k = -760; k < 760; k += 3) v += (a[k + n] || 0) ** 2;
  return clamp((Math.sqrt(v / 507) - 0.012) * 6.2) ** 0.74;
}
const out = final;
function label(str, x, y, font, color, align = "center") {
  out.textAlign = align;
  out.font = font;
  out.fillStyle = color;
  out.fillText(str, x, y);
}
function frame(t) {
  let a = volume(0, t),
    b = volume(1, t),
    c = volume(2, t),
    u = t < 2.48 ? 0 : t < 4.6 ? 1 : 2;
  julie(
    t,
    a + c,
    bell(t - 2.02, 0.14) * a + bell(t - 4.76, 0.11) * c,
    bell(t - 1.2, 0.2) +
      bell(t - 1.75, 0.24) +
      bell(t - 5.27, 0.38) +
      bell(t - 5.8, 0.16),
  );
  marcus(
    t,
    b,
    bell(t - 3.8, 0.19) * b,
    bell(t - 2.96, 0.37) + bell(t - 4.01, 0.25),
  );
  for (let i = 0; i < 2; i++)
    doors[i].position.x = (i ? 1 : -1) * (3 + 620 * smooth((t - 0.12) / 0.79));
  let shot =
    t < 1.02
      ? [0, -94, 1770 - 200 * t]
      : t < 2.48
        ? [182 + 16 * (t - 1), -55, 1110 - 80 * (t - 1)]
        : t < 4.6
          ? [-184 - 11 * (t - 2.48), -43, 1085 - 60 * (t - 2.48)]
          : [34 - 22 * (t - 4.6), -83, 1530 + 92 * (t - 4.6)];
  cam.position.set(...shot);
  for (let i = 0; i < lights.length; i++)
    lights[i].material.opacity = 0.54 + 0.29 * sin(3 * t + i * 3);
  renderer.render(scene, cam);
  out.drawImage(renderer.domElement, 0, 0);
  let g = out.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#20081f3a");
  g.addColorStop(0.32, "#20081f00");
  g.addColorStop(0.64, "#20081f00");
  g.addColorStop(1, "#17091edb");
  out.fillStyle = g;
  out.fillRect(0, 0, W, H);
  let f = t < 1 ? 0 : t < 2.48 ? 1 : t < 4.6 ? 2 : t < 6.4 ? 3 : 0;
  if (f) {
    let words = lines[f - 1],
      who =
        f === 2
          ? "MARCUS REED    /    SALES"
          : "JULIE BENNETT    /    EVENT DIRECTOR";
    out.font = "bold 42px Arial";
    let w = out.measureText(words).width + 68;
    out.fillStyle = "#210f23e5";
    out.fillRect(800 - w / 2, 752, w, 80);
    out.fillStyle = "#44173b";
    out.fillRect(800 - 225, 703, 450, 50);
    label(who, 800, 738, "30px Impact", "#6bffe3");
    label(words, 800, 807, "bold 42px Arial", "#fff8e6");
  }
  if (t > 6.3) {
    let p = smooth((t - 6.3) / 0.46);
    out.fillStyle = "#240c28";
    out.fillRect(0, 0, W, H * p);
    if (p > 0.99) {
      let q = smooth((t - 6.75) / 0.34);
      out.save();
      out.translate(800, 448);
      out.scale(0.89 + 0.11 * q, 0.89 + 0.11 * q);
      out.globalAlpha = q;
      label("SHOW FLOOR", 0, 64, "226px Impact", "#ffefc9");
      out.fillStyle = "#ff206c";
      out.fillRect(-555, 104, 1110 * q, 17);
      label("S U N S E T    Q U A Y", 0, 189, "bold 31px Arial", "#65f9d3");
      out.restore();
    }
  }
  return final.canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
}
window.frame = frame;
