import React, { useRef, useEffect } from "react";
import portraits from "../../docs/ShowFloor/ceo.png";
import type { Person } from "./simulation";

let source: HTMLImageElement;
function sheet() {
  if (!source) {
    source = new Image();
    source.src = portraits;
  }
  return source;
}
// Colours are remapped in the browser so the original lighting and ink survive.
function render(canvas: HTMLCanvasElement, look: number[]) {
  const [sex, tone, cut, hair, jacket, specs, facial, eyes, shirt, pass] = look;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const im = sheet(),
    w = im.width / 5,
    h = im.height / 3;
  c.drawImage(im, cut * w + 2, sex * h + 2, w - 4, h - 4, 0, 0, 324, 324);
  const frame = c.getImageData(0, 0, 324, 324),
    a = frame.data;
  const cx = [
    [164, 164, 166, 168, 165],
    [167, 168, 165, 165, 164],
    [169, 168, 168, 166, 165],
  ][sex][cut];
  const cy = [
    [105, 105, 106, 106, 109],
    [111, 110, 109, 109, 110],
    [111, 113, 112, 113, 113],
  ][sex][cut];
  const ink = [
    [0.92, 0.69, 0.52],
    [1.25, 0.6, 0.34],
    [1.35, 1.05, 0.58],
    [1.05, 1, 1],
    [0.54, 0.52, 0.65],
  ][hair];
  const suit = [
    [0, 0, 0],
    [1.06, 0.42, 0.88],
    [1.18, 1.06, 0.91],
    [0.39, 0.59, 0.91],
    [1.61, 0.43, 0.49],
  ][jacket];
  for (let i = 0; i < a.length; i += 4) {
    const x = (i / 4) % 324,
      y = Math.floor(i / 1296),
      dx = Math.abs(x - cx),
      dy = y - cy;
    const r = a[i],
      g = a[i + 1],
      b = a[i + 2],
      v = 0.32 * r + 0.5 * g + 0.18 * b;
    const head =
      dx < 70 - Math.max(0, -dy - 45) * 0.5 &&
      dy < 96 - Math.max(0, dx - 23) * 0.75;
    const neck = y > 170 && dx < Math.min(54, (321 - y) * 0.62);
    const inHair =
      cut !== 4 &&
      ((dy < -25 && dx < 80) ||
        (dx > 48 &&
          dx < (cut === 1 || cut === 2 ? 107 : 73) &&
          dy < (cut === 1 || cut === 2 ? 104 : 4)));
    if (inHair && v < 92 && g < r && b < r * 1.25 && hair) {
      const l = hair === 2 || hair === 3 ? Math.min(220, v * 2.4) : v * 1.5;
      for (let k = 0; k < 3; k++) a[i + k] = l * ink[k];
    } else if ((head || neck) && r > g * 1.15 && r > b * 1.2 && v > 33) {
      const f = [0.46, 0.26, 0.12, 0, -0.27, -0.49][tone];
      for (let k = 0; k < 3; k++)
        a[i + k] +=
          f *
          (f > 0
            ? (255 - a[i + k]) * Math.min(1, (v - 33) / 56)
            : a[i + k] * (k === 2 ? 0.55 : 1));
    } else if (y > 191 && g > r * 1.3 && b > r * 1.2) {
      const cord = dx < 52 && v > 113;
      const color = cord
        ? pass
          ? [1.55, 0.23, 0.68]
          : null
        : jacket
          ? suit
          : null;
      if (color)
        for (let k = 0; k < 3; k++)
          a[i + k] = color[k] * (v + (jacket === 2 && !cord ? 120 : 0));
    } else if (y > 201 && dx < 55 && r > 140 && g > 115 && b > 90 && shirt) {
      for (let k = 0; k < 3; k++)
        a[i + k] =
          v * (shirt === 1 ? [1.18, 0.25, 0.55] : [0.19, 0.14, 0.2])[k];
    }
  }
  c.putImageData(frame, 0, 0);
  c.save();
  c.translate(cx, cy);
  c.fillStyle = ["#2b1217", "#5a2721", "#966939", "#837575", "#150e1a"][hair];
  if (facial) {
    c.globalAlpha = 0.72;
    const mouth = sex === 0 ? 50 : 58;
    c.save();
    c.translate(0, mouth);
    if (facial === 1)
      c.fill(
        new Path2D(
          "M-49 -27 Q-40 13 -16 15 L16 15 Q40 13 49 -27 L45 10 Q18 43 0 41 Q-19 43 -45 10Z",
        ),
      );
    c.fill(
      new Path2D("M-25 2 Q-18 -11 0 -9 Q18 -11 25 2 Q12 -4 0 -2 Q-12 -4 -25 2"),
    );
    c.restore();
    c.globalAlpha = 1;
  }
  if (specs) {
    c.strokeStyle = "#3f2123";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-10, -3);
    c.lineTo(10, -3);
    c.stroke();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (eyes) {
      c.fillStyle = eyes === 1 ? "#68a483ad" : "#5f8dcdad";
      c.beginPath();
      c.arc(25, 0, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#241320";
      c.beginPath();
      c.arc(25, 0, 2, 0, Math.PI * 2);
      c.fill();
    }
    if (specs) {
      const lens = new Path2D(
        "M6 -6 Q15 -14 52 -9 L50 7 Q49 21 27 20 Q8 19 6 -6Z",
      );
      const shade = c.createLinearGradient(0, -10, 0, 20);
      shade.addColorStop(0, specs === 2 ? "#191224" : "#fff4df50");
      shade.addColorStop(1, specs === 2 ? "#431d2bdb" : "#ffefdb09");
      c.fillStyle = shade;
      c.fill(lens);
      c.stroke(lens);
      c.strokeStyle = "#ffcb81";
      c.lineWidth = 1;
      c.stroke(lens);
    }
    c.restore();
  }
  c.restore();
}
export function Executive({ person }: { person: Person }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = person.look.join();
  useEffect(() => {
    let active = true;
    const draw = () => {
      if (active && ref.current) render(ref.current, person.look);
    };
    const photo = sheet();
    if (photo.complete && photo.naturalWidth) draw();
    else photo.addEventListener("load", draw);
    return () => {
      active = false;
      photo.removeEventListener("load", draw);
    };
  }, [key]);
  return (
    <canvas
      ref={ref}
      width={324}
      height={324}
      className="sfphoto"
      style={{ objectPosition: "center top" }}
      role="img"
      aria-label={person.name}
    />
  );
}

export async function executivePortrait(p: Person) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 324;
  if (p.face && /^data:image\/(jpeg|webp|png);base64,/.test(p.face)) {
    const image = new Image();
    image.src = p.face;
    try {
      await image.decode();
      const side = Math.min(image.width, image.height);
      canvas
        .getContext("2d")!
        .drawImage(
          image,
          (image.width - side) / 2,
          (image.height - side) / 2,
          side,
          side,
          0,
          0,
          324,
          324,
        );
      return canvas.toDataURL("image/jpeg", 0.94);
    } catch {
      /* Fall back to the designed CEO. */
    }
  }
  await sheet().decode();
  render(canvas, p.look);
  return canvas.toDataURL("image/jpeg", 0.94);
}
