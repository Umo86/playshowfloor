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
    body.visible = duo || j === talking;
    body.position.y = (j ? -12 : 9) + breath * 2.9;
    body.position.x = (j ? 206 : -214) + sin(time * 1.6) * 4;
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
let duo = true,
  talking = true;
// Second unit: Sunset Quay indoor marine expo, in metres
const hall = new T.Scene(),
  lens = new T.PerspectiveCamera(49, W / H, 0.05, 140);
hall.background = new T.Color(0xff9666);
hall.fog = new T.FogExp2(0xe78498, 0.013);
const hemi = new T.HemisphereLight(0xffe5f9, 0x893955, 1.7),
  rim = new T.DirectionalLight(0xffc38a, 2.6),
  cool = new T.DirectionalLight(0x96d9ff, 1.3);
rim.position.set(2, 6, -5);
cool.position.set(-4, 4, 7);
hall.add(hemi, rim, cool);
const paint = (color) =>
  new T.MeshPhongMaterial({
    color,
    shininess: 46,
    specular: 0x624967,
    side: T.DoubleSide,
  });
const wine = paint(0x371c3b),
  metal = paint(0x665074),
  white = paint(0xffecd6),
  ink = paint(0x0a2033),
  sea = paint(0x086168),
  pink = paint(0xd00857),
  steel = paint(0xeac8ad);
let city = scene.children
  .find((o) => o.geometry?.type === "PlaneGeometry")
  .clone();
city.position.set(0, 12, -31);
city.scale.setScalar(0.032);
hall.add(city);
const sign = (str, col, txt = "#ffecc8", font = 156) => {
  let p = canvas(1024, 320);
  p.fillStyle = col;
  p.fillRect(0, 0, 1024, 320);
  p.fillStyle = txt;
  p.font = font + "px Impact";
  p.textAlign = "center";
  p.fillText(str, 512, 218, 944);
  p.fillStyle = "#ff1569";
  p.fillRect(66, 256, 425, 11);
  p.fillStyle = "#58fbd6";
  p.fillRect(491, 256, 467, 11);
  return tex(p);
};
const strip = mat(0xffe2b3),
  aqua = mat(0x58fbd6),
  hot = mat(0xff247e);
const glow = canvas(128, 128),
  gl = glow.createRadialGradient(64, 64, 0, 64, 64, 64);
gl.addColorStop(0, "#fff1baff");
gl.addColorStop(0.14, "#ffba7880");
gl.addColorStop(1, "#ff685500");
glow.fillStyle = gl;
glow.fillRect(0, 0, 128, 128);
function light(g, x, y, z, w, col = 0xffc473) {
  let l = new T.Sprite(
    new T.SpriteMaterial({
      map: tex(glow).map,
      color: col,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  g.add(l);
  l.position.set(x, y, z);
  l.scale.set(w, w, 1);
}
for (let x = -24; x <= 24; x += 4) box(hall, x, 8, -26, 0.18, 18, 0.23, metal);
for (let y = 0; y < 19; y += 3) box(hall, 0, y, -26, 62, 0.13, 0.2, metal);
for (let z = -25; z < 24; z += 6) {
  for (let y of [10, 10.7]) box(hall, 0, y, z, 44, 0.16, 0.19, ink);
  for (let x = -20; x < 21; x += 1.2)
    box(hall, x, 10.35, z, 0.08, 1.36, 0.1, metal).rotation.z =
      Math.sign(sin(x * 2.61799 + 0.4)) * 1;
  for (let x = -18; x < 20; x += 4) {
    box(hall, x, 9.76, z, 0.6, 0.4, 0.6, ink);
    box(hall, x, 9.54, z, 0.47, 0.02, 0.48, strip);
    light(hall, x, 9.53, z, 3.2);
  }
  for (let x of [-20, 20]) box(hall, x, 5, z, 0.52, 10, 0.52, metal);
}
for (let x = -24; x <= 24; x += 4) box(hall, x, 11, 0, 0.2, 0.28, 55, ink);
box(hall, 0, -0.1, 0, 60, 0.2, 60, paint(0x774969));
box(hall, 0, 0, 0, 5, 0.025, 52, pink);
for (let x of [-2.43, 2.43]) box(hall, x, 0.022, 0, 0.06, 0.024, 52, strip);
for (let j = -15; j <= 20; j += 3) {
  box(hall, 0, 0.021, j, 0.055, 0.02, 1.8, 0xf57eb4);
}
function boat(parent, x, y, z, colour) {
  const boat = group(parent, x, y, z);
  // Fair the bow and chine between successive hull cross sections.
  let v = [],
    inds = [];
  let profiles = [
    [-3, 1.02, 0.15],
    [-2, 1.14, 0.08],
    [0.4, 1.13, 0.04],
    [1.9, 0.91, 0.17],
    [3, 0.47, 0.45],
    [3.75, 0.035, 0.8],
  ];
  for (let [idx, [l, b, h]] of profiles.entries()) {
    let Y = 1.32 + 0.1 * max(0, l - 1);
    for (let [xx, yy] of [
      [-b, Y],
      [-b * 0.79, h + 0.28],
      [0, h],
      [b * 0.79, h + 0.28],
      [b, Y],
      [-b, Y],
    ]) {
      v.push(xx, yy, l);
      let k = v.length / 3 - 1;
      if (idx && k % 6) inds.push(k - 7, k - 1, k, k - 7, k, k - 6);
    }
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  geo.setIndex(inds);
  geo.computeVertexNormals();
  mesh(boat, geo, colour);
  for (let s of [-1, 1]) {
    let pts = profiles.map(
      ([l, b]) => new T.Vector3(b * s, 1.31 + 0.1 * max(0, l - 1), l),
    );
    mesh(
      boat,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 36, 0.063, 8, false),
      white,
    );
    pts.forEach((p, i) => {
      if (i % 2 === 0)
        box(boat, p.x, p.y + 0.14, p.z, 0.026, 0.28, 0.026, steel);
      p.y += 0.28;
    });
    mesh(
      boat,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 36, 0.021, 6, false),
      steel,
    );
    for (let i = 0; i < 3; i++)
      orb(boat, s * 1.08, 1.01, 0.5 - i * 0.76, 0.051, 0.102, 0.245, ink);
  }
  box(boat, 0, 1.4, -0.35, 1.78, 0.31, 2.8, white);
  box(boat, 0, 1.84, -0.51, 1.46, 0.63, 1.9, ink);
  box(boat, 0, 1.8, 0.47, 1.51, 0.67, 0.08, sea).rotation.x = -0.5;
  for (let a of [-1, 1])
    for (let b of [-1, 1])
      box(boat, a * 0.74, 1.86, -0.54 + b * 0.92, 0.046, 0.68, 0.07, white);
  box(boat, 0, 2.22, -0.7, 1.86, 0.12, 2.65, white);
  box(boat, 0, 2.34, -0.55, 0.5, 0.14, 0.5, metal);
  box(boat, 0, 2.78, -0.44, 0.03, 0.85, 0.03, metal);
  box(boat, 0, 3, -0.44, 1.1, 0.08, 0.1, white);
  return boat;
}
const spinning = [],
  people = [],
  brandNames = [
    "NORTHWAKE",
    "COBALT QUAY",
    "SEABOURNE",
    "FARWATER",
    "TIDELINE",
    "HORIZON BAY",
    "HARROW MARINE",
    "CAPE REEF",
  ];
for (let i = 0; i < 8; i++) {
  let s = i % 2 === 0 ? 1 : -1,
    z = (Math.floor(i / 2) - 1.5) * 10;
  const pod = group(hall, s * 8, 0, z),
    base = i % 3 === 0 ? wine : sea;
  box(pod, 0, 0.08, 0, 10, 0.16, 9, white);
  box(pod, 0, 0.17, 0, 9.93, 0.075, 8.94, base);
  for (let [r, h, c] of [
    [4, 0.22, ink],
    [3.95, 0.29, i % 2 ? hot : aqua],
    [3.87, 0.36, white],
  ])
    mesh(pod, new T.CylinderGeometry(r, r, 0.11, 64), c, 0, h, 0);
  const yacht = boat(pod, 0, 0.43, 0, [white, sea, white, pink][i % 4]);
  spinning.push(yacht);
  box(pod, s * 4.7, 2.4, 0, 0.24, 4.8, 9, base);
  for (let v of [-4, 4]) {
    box(pod, s * 3, 2.3, v, 0.19, 4.45, 0.2, metal);
    box(pod, s * 0.1, 4.62, v, 7.9, 0.16, 0.16, strip);
  }
  box(pod, s * -0.1, 5.5, -3.94, 8.1, 1.68, 0.2, base);
  box(
    pod,
    s * -0.1,
    5.5,
    -3.8,
    7.95,
    1.6,
    0.07,
    sign(brandNames[i], i % 2 ? "#2b1638" : "#0c4758"),
  );
  box(pod, -3.93 * s, 0.68, 2.4, 1.3, 0.98, 2.72, white);
  box(pod, -3.93 * s, 1.2, 2.4, 1.35, 0.07, 2.78, ink);
  for (let j = 0; j < 2; j++) {
    let p = group(pod, -4.1 * s, 0, -2.2 + j * 1.5);
    mesh(p, new T.CylinderGeometry(0.26, 0.2, 0.61, 20), wine, 0, 0.44, 0);
    for (let a = 0; a < 8; a++) {
      let l = orb(
        p,
        0.14 * cos(a),
        0.96 + rand() * 0.37,
        0.16 * sin(a),
        0.08,
        0.51,
        0.07,
        sea,
      );
      l.rotation.z = 0.5 * cos(a);
      l.rotation.x = 0.5 * sin(a);
    }
  }
}
let expo = group(hall, 0, 7.33, -9);
for (let x of [-4, 4]) box(expo, x, 1.5, 0, 0.031, 3, 0.031, metal);
box(expo, 0, 0, 0, 9.6, 3, 0.2, sign("WAVE EXPO", "#451433", "#ffedd1", 193));
for (let i = 0; i < 20; i++) {
  let h = group(hall, 0, 0, 0),
    derm = paint([0x9c5442, 0xe09670, 0x733623][i % 3]);
  for (let side of [-1, 1])
    orb(h, side * 0.048, 1.69, 0.127, 0.012, 0.01, 0.008, ink);
  let jacket = [wine, sea, ink, white][i % 4],
    vest = i % 3 === 1 ? paint(0xff8227) : jacket;
  orb(h, 0, 1.67, 0, 0.129, 0.166, 0.135, derm);
  mesh(
    h,
    new T.SphereGeometry(0.15, 12, 9, 0, tau, 0, 1.34),
    i % 3 === 1 ? steel : ink,
    0,
    1.7,
    0,
  );
  mesh(h, new T.CylinderGeometry(0.21, 0.17, 0.64, 9), vest, 0, 1.18, 0);
  box(h, 0, 1.27, 0.2, 0.081, 0.122, 0.02, white);
  let limbs = [];
  for (let side of [-1, 1]) {
    let leg = group(h, side * 0.106, 0.92, 0),
      arm = group(h, side * 0.23, 1.4, 0);
    mesh(leg, new T.CylinderGeometry(0.095, 0.07, 0.87, 8), ink, 0, -0.433, 0);
    box(leg, 0, -0.865, 0.045, 0.145, 0.106, 0.243, wine);
    mesh(
      arm,
      new T.CylinderGeometry(0.082, 0.061, 0.52, 8),
      jacket,
      0,
      -0.255,
      0,
    );
    orb(arm, 0, -0.55, 0, 0.06, 0.09, 0.06, derm);
    limbs.push(leg, arm);
  }
  people.push({ h, limbs });
}
const screen = group(hall, 0, 3, -23);
box(screen, 0, -2.98, 0, 16, 0.6, 5, wine);
box(screen, 0, 0.65, 0, 14, 6, 0.4, ink);
box(screen, 0, 0.65, 0.22, 13.6, 5.6, 0.03, sign("MAIN STAGE", "#23142e"));
let timer = canvas(1024, 320),
  display = box(screen, 0, 0.64, 0.32, 13.5, 5.5, 0.02, tex(timer));
for (let x of [-7, 7]) box(screen, x, 0.65, 0.22, 0.08, 5.99, 0.1, hot);
function tour(t, i, f) {
  for (let [n, m] of spinning.entries())
    m.rotation.y = t * 0.092 + n * 3.1 + 0.7;
  for (let [n, { h, limbs }] of people.entries()) {
    let side = n % 2 ? 1 : -1,
      walk = n < 10,
      phase = walk ? sin(6 * t + n) * 0.42 : 0;
    h.position.set(
      walk ? side * (1.4 + 0.54 * sin(n * 4)) : side * 2.78,
      0.04 + abs(phase) * 0.06,
      walk ? ((n * 8.45 + t * 1.25) % 40) - 20 : -18 + (n - 10) * 3.7,
    );
    h.rotation.y = walk ? 0 : (-side * pi) / 2;
    limbs[0].rotation.x = phase;
    limbs[2].rotation.x = -phase;
    limbs[1].rotation.x = -phase * 0.7;
    limbs[3].rotation.x = walk ? phase * 0.7 : -1 + sin(t * 2 + n) * 0.24;
  }
  display.visible = i >= 7;
  if (display.visible) {
    timer.fillStyle = "#221027";
    timer.fillRect(0, 0, 1024, 320);
    timer.fillStyle = "#ff2978";
    timer.font = "61px Impact";
    timer.textAlign = "center";
    timer.fillText("DOORS OPEN IN", 512, 81);
    timer.fillStyle = "#fff2cc";
    timer.font = "220px Impact";
    timer.fillText("00:18:0" + (i === 7 ? 3 - Math.floor(f * 3) : 0), 512, 278);
    display.material.map.needsUpdate = true;
  }
  if (i === 0) {
    lens.position.set(2.5 - 3 * f, 7.7 - 4.5 * f, 20 - 16 * f);
    lens.lookAt(0, 3.88, -12);
  }
  if (i === 4) {
    let a = 1.22 - 0.83 * f;
    lens.position.set(8 - 6.6 * sin(a), 2.24 + 1.4 * f, -5 + 6.6 * cos(a));
    lens.lookAt(8, 1.75, -5);
  }
  if (i === 7) {
    lens.position.set(0.7 - 1.4 * f, 2.1 + 1.36 * f, -4 - 8 * f);
    lens.lookAt(0, 3.35, -23);
  }
  if (i === 11) {
    lens.position.set(-2 + 4 * f, 3.22, 6 - 6 * f);
    lens.lookAt(0, 4, -13);
  }
  renderer.render(hall, lens);
}
const { lines, frames } = await (await fetch("/cinema/timeline.json")).json();
let takes = await Promise.all(
  lines.map(
    async (_, i) =>
      new Float32Array(
        await (await fetch("/cinema/line" + i + ".wav")).arrayBuffer(),
        44,
      ),
  ),
);
function volume(i, t) {
  let a = takes[i],
    v = 0,
    n = Math.round((t - lines[i].start + 0.025) * 24000);
  if (n < 0 || n >= a.length) return 0;
  for (let k = -760; k < 760; k += 3) v += (a[k + n] || 0) ** 2;
  return clamp((Math.sqrt(v / 507) - 0.012) * 6.8) ** 0.76;
}
const out = final;
function label(str, x, y, font, color, align = "center") {
  out.textAlign = align;
  out.font = font;
  out.fillStyle = color;
  out.fillText(str, x, y);
}
function frame(t) {
  let i = lines.findLastIndex((l) => t >= l.cut),
    { actor, copy, cut } = lines[i],
    end = lines[i + 1]?.cut || frames / 24,
    dt = t - cut,
    p = dt / (end - cut);
  let a = volume(i, t),
    J = actor === "Julie",
    pair = [1, 2, 6, 9].includes(i);
  duo = pair;
  talking = J;
  julie(
    t,
    J ? a : 0,
    J ? a * (0.39 + 0.34 * sin(t * 15)) : 0,
    J ? 0.24 + 0.45 * bell(dt - 0.45, 0.25) + a * 0.4 : 0.11,
  );
  marcus(
    t,
    J ? 0 : a,
    J ? 0 : a * (0.39 + 0.36 * sin(t * 14)),
    J ? 0.18 : 0.24 + 0.48 * bell(dt - 0.38, 0.24) + a * 0.43,
  );
  if ([0, 4, 7, 11].includes(i)) {
    tour(t, i, p);
  } else {
    doors.forEach(
      (d, n) => (d.position.x = (n ? 1 : -1) * (3 + 650 * smooth(dt / 0.58))),
    );
    if (i !== 1) doors.forEach((d, n) => (d.position.x = (n ? 1 : -1) * 860));
    let z = pair ? (i === 1 ? 1780 - 210 * p : 1580 + 104 * p) : 1170 - 210 * p;
    cam.position.set(
      pair
        ? J
          ? -30 + 65 * p
          : 35 - 68 * p
        : J
          ? 155 + 34 * p
          : -177 - 34 * p,
      pair ? -84 : -55,
      z,
    );
    for (let n = 0; n < lights.length; n++)
      lights[n].material.opacity = 0.57 + 0.27 * sin(3 * t + n * 3);
    renderer.render(scene, cam);
  }
  out.drawImage(renderer.domElement, 0, 0);
  let overlay = out.createLinearGradient(0, 0, 0, H);
  overlay.addColorStop(0, "#20081f47");
  overlay.addColorStop(0.32, "#20081f00");
  overlay.addColorStop(0.61, "#20081f00");
  overlay.addColorStop(1, "#17091edb");
  out.fillStyle = overlay;
  out.fillRect(0, 0, W, H);
  if (i === 0) {
    out.globalAlpha = clamp(t * 2) * clamp((end - t) * 3);
    out.fillStyle = "#290d28da";
    out.fillRect(55, 66, 340, 100);
    label("SUNSET QUAY", 78, 122, "50px Impact", "#fff0ca", "left");
    label(
      "WAVE EXPO    /    HALL  01",
      79,
      153,
      "bold 20px Arial",
      "#54ffce",
      "left",
    );
    out.globalAlpha = 1;
  }
  let who =
    actor === "radio"
      ? "FLOOR CONTROL    /    RADIO"
      : J
        ? "JULIE BENNETT    /    EVENT DIRECTOR"
        : "MARCUS REED    /    SALES";
  let title = i === 12 ? smooth((dt - 1.25) / 0.32) : 0;
  if (!title) {
    out.font = "bold 38px Arial";
    let w = out.measureText(copy).width + 68;
    out.fillStyle = "#210f23ed";
    out.fillRect(800 - w / 2, 752, w, 76);
    out.fillStyle = "#44173b";
    out.fillRect(800 - 225, 703, 450, 50);
    label(who, 800, 738, "30px Impact", "#6bffe3");
    label(copy, 800, 805, "bold 38px Arial", "#fff8e6");
  }
  if (title) {
    out.fillStyle = "#240c28";
    out.fillRect(0, 0, W, H * title);
    if (title === 1) {
      let q = smooth((dt - 1.57) / 0.26);
      out.save();
      out.translate(800, 448);
      out.scale(0.89 + 0.11 * q, 0.89 + 0.11 * q);
      out.globalAlpha = q;
      label("SHOW FLOOR", 0, 64, "226px Impact", "#ffefc9");
      out.fillStyle = "#ff206c";
      out.fillRect(-555, 104, 1110 * q, 17);
      label("Y O U R    C A L L", 0, 189, "bold 31px Arial", "#65f9d3");
      out.restore();
    }
  }
  return final.canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
}
window.frame = frame;
window.framesCount = frames;
