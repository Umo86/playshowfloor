import fs from "node:fs";
const path = "cinema/",
  rate = 24000,
  sec = 200 / 24;
const takes = [0, 1, 2].map(
  (i) =>
    new Float32Array(fs.readFileSync(path + "take" + i + ".wav").buffer, 44),
);
const times = [0.72, 2.21, 4.41],
  { exp, sin, min, max, sqrt, PI } = Math,
  w = 2 * PI;
let seed = 1922,
  noise = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2147483648 - 1,
  mono = new Float32Array(rate * sec);
const sample = (t, f) => sin(t * f * w);
const music = [
  [130.81, 196, 246.94, 293.66, 329.63],
  [110, 164.81, 196, 261.63, 329.63],
  [87.31, 174.61, 220, 261.63, 329.63],
  [98, 196, 246.94, 293.66, 440],
  [130.81, 196, 246.94, 293.66, 392],
  [110, 164.81, 220, 261.63, 329.63],
];
let air = 0,
  room = 0,
  last = 0;
for (let s = 0; s < mono.length; s++) {
  let t = s / rate,
    beat = 0.42,
    index = Math.floor(t / beat),
    u = t - index * beat,
    local = t % (4 * beat),
    h = music[Math.floor(t / (4 * beat))],
    k = 0;
  let gust = noise(),
    high = gust - last;
  last = gust;
  room = 0.993 * room + gust * 0.007;
  air = 0.83 * air + gust * 0.17;
  let voice = takes.reduce((v, a, i) => {
    let p = s - Math.round(times[i] * rate);
    return (
      v + (a[p] || 0) + 0.08 * (a[p - 1690] || 0) + 0.045 * (a[p - 2854] || 0)
    );
  }, 0);
  let pad = 0;
  for (let n of h) pad += sample(t, n) * 0.0039 + sample(t, n * 1.003) * 0.0039;
  k += pad * min(1, local * 36, (4 * beat - local) * 19);
  k +=
    0.036 * sample(local, h[0] / 2) * exp(-1.55 * local) * min(1, local * 85);
  k +=
    0.07 *
    sin(w * (49 * u + 6 * (1 - exp(-16 * u)))) *
    exp(-17 * u) *
    (index % 2 === 0 ? 1 : 0.2);
  let arp = h[[3, 2, 4, 2][index % 4]];
  k +=
    0.023 *
    (sample(u, arp * 2) + 0.25 * sample(u, arp * 3)) *
    exp(-8 * u) *
    min(u * 240, 1);
  if (index % 2 === 1) k += air * 0.036 * exp(-22 * u);
  k += high * 0.008 * exp(-48 * (u % (beat / 2)));
  let mix =
    k * (t < 0.8 ? 0.9 : t < 6.25 ? 0.46 : 1.26) + 0.009 * air + 0.03 * room;
  for (let x of [0.42, 6.51]) {
    mix += exp(-(((t - x) / 0.19) ** 2)) * (air * 0.075 + room * 0.32);
  }
  let m = t - 6.76;
  if (m > 0)
    for (let f of [110, 220, 329.63, 493.88, 659.25])
      mix += sample(m, f) * min(1, m * 90) * exp(-m * 2) * 0.046;
  mono[s] =
    0.93 *
    Math.tanh(mix * 1.5 + voice * 1.92) *
    max(0, min(1, t * 8, (sec - t) * 2.2));
}
fs.writeFileSync(path + "mix.raw", Buffer.from(mono.buffer));
