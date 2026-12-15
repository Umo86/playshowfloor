import React, { useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { batch, figureParts } from "./FloorFigures";
import { cycle, type Plan } from "./engine/floor";
import { tones } from "./data/hall";
import { condition } from "./engine/plan";
import type { Game, Item } from "./engine/game";
function ramp(t: number, start: number, end: number) {
  const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
}
export function Worksite({
  plan,
  g,
  clock,
  items,
}: {
  plan: Plan;
  g: Game;
  clock: React.MutableRefObject<number>;
  items: Item[];
}) {
  const layer = useMemo(
    () => batch(plan.jobs.length * 14 + plan.crews * 2 * figureParts),
    [plan],
  );
  const palette = useMemo(
    () => new Map(plan.jobs.map((a) => [a.id, tones[condition(g, a, items)]])),
    [plan, items],
  );
  useEffect(() => () => layer.dispose(), [layer]);
  useFrame(() => {
    const { box: draw, person: worker } = layer;
    for (let i = 0; i < plan.jobs.length; i++) {
      const a = plan.jobs[i],
        { x, z } = a;
      const sx = (a.plot?.w ?? 4) / 4,
        sz = (a.plot?.d ?? 4) / 4;
      const box: typeof draw = (px, y, pz, w, h, d, ...args) =>
        draw(
          x + (px - x) * sx,
          y,
          z + (pz - z) * sz,
          w * sx,
          h,
          d * sz,
          ...args,
        );
      const person: typeof worker = (id, px, pz, ...args) =>
        worker(id, x + (px - x) * sx, z + (pz - z) * sz, ...args);
      const elapsed = clock.current - cycle * Math.floor(i / plan.crews);
      const f = Math.min(
        1,
        Math.max(0, (elapsed - (i % 3) * 0.24) / (cycle - 0.5)),
      );
      const t = plan.removing ? 1 - f : f;
      const brand = ["#fa8856", "#217786", "#efbe41", "#db5142", "#4d80b1"][
        a.id % 5
      ];
      const tone = palette.get(a.id)!;
      const base = ramp(t, 0, 0.11),
        wall = ramp(t, 0.12, 0.42),
        sign = ramp(t, 0.43, 0.66),
        desk = ramp(t, 0.65, 0.94);
      if (base > 0) box(x, 0.024, z, 0.95, 0.05, 0.95 * base, tone);
      else if (!plan.removing) {
        for (const edge of [-1, 1])
          box(x, 0.006, z + 0.42 * edge, 0.86, 0.01, 0.034, "#e7a71e");
      }
      if (t > 0.09) {
        // Tilt the rear panel about its bottom edge. The printed panel shares its pivot.
        const angle = ((1 - wall) * Math.PI) / 2;
        const panel = (
          height: number,
          offset: number,
          w: number,
          h: number,
          d: number,
          color: string,
        ) =>
          box(
            x,
            0.05 + height * Math.cos(angle) - offset * Math.sin(angle),
            z - 0.39 + height * Math.sin(angle) + offset * Math.cos(angle),
            w,
            h,
            d,
            color,
            0,
            angle,
          );
        panel(0.305, 0, 0.89, 0.61, 0.06, "#fffcf1");
        panel(0.43, 0.044, 0.67, 0.22, 0.035, brand);
      }
      if (wall > 0.6) {
        const lift = ramp(t, 0.34, 0.55);
        if (a.k === 0)
          box(
            x - 0.42,
            0.05 + 0.305 * lift,
            z,
            0.05,
            0.61 * lift,
            0.85,
            "#fdf5e9",
          );
        else
          for (const side of [-1, 1])
            box(
              x + side * 0.34,
              0.05 + 0.38 * lift,
              z - 0.27,
              0.13,
              0.76 * lift,
              0.12,
              brand,
            );
      }
      if (sign > 0)
        box(x, 0.16 + 0.56 * sign, z - 0.39 * sign, 0.96, 0.17, 0.1, brand);
      if (desk > 0) {
        const pos = z + 0.17 + 0.23 * (1 - desk);
        box(x - 0.14, 0.18, pos, 0.47, 0.26, 0.23, "#fff6dc");
        box(x - 0.14, 0.32, pos, 0.5, 0.044, 0.25, brand);
        box(x + 0.21, 0.17, pos - 0.04, 0.16, 0.24, 0.16, "#374e52");
      }
      if (elapsed >= 0 && elapsed < cycle) {
        const approach = ramp(t, 0, 0.16) - ramp(t, 0.8, 1);
        const reach = 0.2 + approach * (1.35 + 0.6 * Math.sin(t * 27));
        const step = Math.sin(t * 37) * (1 - 0.85 * approach);
        const pos = 0.38 - 0.25 * approach + 0.17 * (1 - wall) * approach;
        person(
          i,
          x + 0.29,
          z + Math.min(0.415, pos + 0.235 * ramp(t, 0.62, 0.77)),
          Math.PI + 0.24,
          step,
          true,
          reach,
          0.05 * base,
        );
        person(
          i + 2,
          x - 0.25,
          z + Math.min(0.42, pos + 0.28 * ramp(t, 0.62, 0.73)),
          Math.PI - 0.22,
          -step,
          true,
          reach * 0.94,
          0.05 * base,
        );
        if (t < 0.14 || t > 0.92) {
          box(x, 0.13, z + 0.29, 0.24, 0.2, 0.17, "#a56938");
          box(x, 0.235, z + 0.29, 0.05, 0.014, 0.18, "#ffda8f");
        }
      }
    }
    layer.finish();
  });
  return <primitive object={layer.mesh} />;
}
