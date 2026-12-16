import fs from "node:fs";
const rows = [
  [
    "radio",
    "Control, this is Hall One. We’ve got a queue all the way down to the water.",
    "bf_emma",
    1.09,
  ],
  ["Julie", "Hey! What kept you?", "af_bella", 1.03],
  ["Marcus", "We’ve been waiting for you, boss.", "am_puck", 1.05],
  ["Julie", "Come on. We’ve got an event to put on.", "af_bella", 1.05],
  [
    "Marcus",
    "See that boat? Took us three days to get it through the door.",
    "am_puck",
    1.05,
  ],
  [
    "Julie",
    "Two days. You spent the first day looking for the keys.",
    "af_bella",
    1.02,
  ],
  ["Marcus", "Okay, fair.", "am_puck", 0.99],
  ["radio", "Julie? Our headline sponsor just pulled out.", "bf_emma", 1.08],
  ["Marcus", "You’re kidding. That’s forty-two grand!", "am_puck", 1.05],
  ["Julie", "Right. Eighteen minutes till we open.", "af_bella", 0.99],
  ["Julie", "I can get their biggest rival on the phone.", "af_bella", 1.04],
  ["Marcus", "Or we give that screen to the exhibitors.", "am_puck", 1.02],
  ["Julie", "Your call, boss.", "af_bella", 0.94],
];
let rate = 24000,
  time = 0.43,
  lines = [];
let voices = rows.map(([actor, copy], i) => {
  let wave = fs.readFileSync("cinema/line" + i + ".wav"),
    a = new Float32Array(
      wave.buffer,
      wave.byteOffset + 44,
      (wave.length - 44) / 4,
    );
  let first = a.findIndex((n) => Math.abs(n) > 0.015),
    last = a.findLastIndex((n) => Math.abs(n) > 0.015);
  let start = time - first / rate,
    cut = time - (i === 0 ? 0.43 : i === 7 ? 0.45 : 0.18);
  lines.push({ actor, copy, start, cut });
  time +=
    (last - first) / rate +
    [0.55, 0.3, 0.26, 0.4, 0.19, 0.18, 0.75, 0.48, 0.46, 0.23, 0.24, 0.56, 2][
      i
    ];
  return a;
});
let frames = Math.ceil(time * 24);
fs.writeFileSync("cinema/timeline.json", JSON.stringify({ lines, frames }));
console.log(
  lines.map((x) => Math.round(24 * x.cut)),
  frames,
);
let audio = new Float32Array(frames * 1000),
  seed = 223;
const noise = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1;
const { exp, min, max, sin, PI } = Math,
  w = 2 * PI;
let air = 0,
  lo = 0,
  high = 0,
  room = 0,
  prev = 0;
let alert = lines[7].cut,
  final = lines[12].cut;
for (let s = 0; s < audio.length; s++) {
  const t = s / rate;
  let n = noise();
  air += 0.13 * (n - air);
  room += 0.017 * (air - room);
  let music = 0;
  const step = 0.375,
    b = Math.floor(t / step),
    u = t % step,
    l = t % (step * 4);
  let chord = [
    [110, 164.81, 220, 261.63, 329.63],
    [87.31, 174.61, 220, 261.63, 329.63],
    [130.81, 196, 246.94, 293.66, 392],
    [98, 196, 246.94, 293.66, 440],
  ][Math.floor(b / 4) % 4];
  let pad =
    chord
      .map((f) => sin(w * f * t) + sin(w * f * 1.0015 * t))
      .reduce((a, b) => a + b) * 0.003;
  music += pad * min(1, l * 15, (4 * step - l) * 10);
  music += 0.055 * sin(l * chord[0] * 0.5 * w) * exp(-2 * l) * min(1, l * 80);
  if (!(b % 2))
    music += 0.094 * sin(w * (47 * u + 3 * (1 - exp(-30 * u)))) * exp(-17 * u);
  let arp = chord[[3, 2, 4, 2][b % 4]];
  music +=
    0.017 *
    (sin(u * w * arp * 2) + 0.25 * sin(u * w * arp * 3)) *
    exp(-7 * u) *
    min(1, u * 190);
  music += (n - prev) * 0.008 * exp(-72 * (u % (step / 2)));
  if (b % 4 === 2) music += 0.09 * air * exp(-22 * u);
  prev = n;
  let out = music * (t < alert ? 0.74 : 0.14) + air * 0.005 + room * 0.04;
  for (let [i, line] of lines.entries()) {
    let idx = Math.round((t - line.start) * rate),
      data = voices[i],
      signal = data[idx] || 0;
    if (idx < 0 || idx > data.length + 3000) continue;
    if (line.actor === "radio") {
      lo += 0.07 * (signal - lo);
      high += 0.59 * (signal - lo - high);
      signal = 0.29 * Math.tanh(high * 6) + n * 0.009;
      if (idx < 2350 && idx > 200) signal += 0.054 * sin(w * 810 * t);
    }
    out +=
      (signal +
        (data[idx - 1370] || 0) * 0.067 +
        (data[idx - 2901] || 0) * 0.038) *
      1.91;
  }
  if (t >= alert && t < alert + 3) {
    let dt = (t - alert) % 1;
    out += 0.048 * sin(dt * 640 * w) * exp(-13 * dt);
  }
  if (t > final + 1.18) {
    let m = t - final - 1.18;
    for (let f of [65.4, 130.81, 196, 261.63, 329.63])
      out += sin(w * m * f) * min(1, m * 90) * exp(-m * 2) * 0.068;
  }
  for (let j of [0, 4, 7, 11, 12])
    out +=
      exp(-(((t - lines[j].cut) / 0.18) ** 2)) * (air * 0.052 + room * 0.21);
  audio[s] = 0.94 * Math.tanh(out) * min(1, t * 9, (audio.length - s) / 8000);
}
fs.writeFileSync("cinema/mix2.raw", Buffer.from(audio.buffer));
