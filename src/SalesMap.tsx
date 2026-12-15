import React, { useState } from "react";
import { exhibitorName } from "./data/people";
import { catalogue, codes } from "./data/hall";
import { arrange, width } from "./engine/plan";
import { bounds, code, listed } from "./engine/layout";
import { sold, type Game } from "./engine/game";
import { capacity } from "./engine/formulas";
import { gb } from "./Setup";
import { LayoutGrid, Building2 } from "./Icons";
import "./sales-map.css";

export function SalesMap({
  g,
  target,
  back,
  build,
}: {
  g: Game;
  target?: number;
  back: () => void;
  build: () => void;
}) {
  const [pick, select] = useState<number>();
  const n = width(g),
    m = n * 4,
    items = arrange(g);
  const chosen =
    items.find((a) => a.id === pick) ??
    items.find((a) => a.id === target) ??
    items.find((a) => a.id === g.stands.at(-1)?.id);
  const stand = g.stands.find((s) => s.id === chosen?.id);
  const gate = items.find((a) => a.k === 9);
  const plot = chosen?.plot;
  const available = capacity(g.gross) - sold(g);
  const label = (id: number, k: number) =>
    id >= 0 ? exhibitorName(id, g.type) : k < 2 ? "For sale" : catalogue[k];
  return (
    <div className="salesMap">
      <div className="salesDrawing">
        <svg
          role="group"
          aria-label="Floor plan showing booked stands and facilities"
          viewBox={[-1, -1, m + 2, m + 2].join(" ")}
        >
          <defs>
            <pattern
              id="hallGrid"
              width="16"
              height="16"
              patternUnits="userSpaceOnUse"
            >
              <rect width="16" height="16" fill="#303c51" />
              <rect
                x="4"
                y="4"
                width="12"
                height="12"
                rx=".45"
                fill="#e7e2d4"
              />
              <path
                d="M4 8h12M4 12h12M8 4v12M12 4v12"
                stroke="#c3bfb6"
                strokeWidth=".13"
                strokeDasharray=".55 .3"
              />
              <path
                d="M5 2h10M2 5v10"
                stroke="#637189"
                strokeWidth=".14"
                strokeDasharray=".9 .7"
              />
            </pattern>
          </defs>
          <rect
            x="-.45"
            y="-.45"
            width={m + 0.9}
            height={m + 0.9}
            fill="url(#hallGrid)"
            stroke="#172033"
            strokeWidth=".9"
            rx="1.2"
          />
          {Array.from({ length: (n - 1) / 4 }, (_, i) => (
            <g key={i}>
              <text x={10 + 16 * i} y={2.7}>
                {String(i + 1).padStart(2, "0")}
              </text>
              <text x={2} y={10.7 + 16 * i}>
                {String.fromCharCode(65 + i)}
              </text>
            </g>
          ))}
          {items.map((a) => {
            const { left, top, w, d } = bounds(a);
            const sold = a.id >= 0;
            const text =
              sold || a.plot
                ? String(a.plot?.number ?? a.id + 1)
                : a.id === -500
                  ? "+"
                  : codes[a.k];
            const name = label(a.id, a.k);
            const active = chosen?.id === a.id;
            return (
              <g
                key={a.id}
                transform={"translate(" + left + " " + top + ")"}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={name + " · " + text}
                onClick={() => select(a.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(a.id);
                  }
                }}
              >
                <title>{name}</title>
                <rect
                  x=".12"
                  y=".12"
                  width={w - 0.24}
                  height={d - 0.24}
                  rx=".32"
                  fill={
                    active
                      ? "#ef431e"
                      : sold
                        ? "#2c45cb"
                        : listed(a) || a.id === -500
                          ? "#ffbe33"
                          : "#007457"
                  }
                />
                <text
                  x={w / 2}
                  y={d / 2}
                  dy=".34em"
                  style={{
                    fontSize: Math.min(
                      1.66,
                      (w - 0.55) / (0.63 * text.length),
                      d * 0.57,
                    ),
                    fill: !active && !sold && a.k < 2 ? "#1c1b1b" : "#fff",
                  }}
                >
                  {text}
                </text>
              </g>
            );
          })}
          {gate && (
            <text x={Math.max(9, Math.min(m - 9, 4 * gate.x + 2))} y={m - 1.3}>
              ↑ ENTRANCE
            </text>
          )}
          {chosen && (
            <g
              pointerEvents="none"
              transform={
                "translate(" +
                (4 * chosen.x + 2) +
                " " +
                (4 * chosen.z + 2) +
                ")"
              }
            >
              <circle
                className="salesPulse"
                r="3.45"
                fill="none"
                stroke="#ffbe33"
                strokeWidth=".7"
              />
              <path
                d="M0 -2.5 -2.1 -5.4A2.7 2.7 0 1 1 2.1 -5.4Z"
                fill="#ef431e"
                stroke="white"
                strokeWidth=".36"
              />
              <circle cy="-7" r="1" fill="white" />
            </g>
          )}
        </svg>
      </div>
      <div className="salesKey">
        <button onClick={back}>
          <Building2 size={16} />
          View office
        </button>
        <div className="salesPin" aria-live="polite">
          <span>
            {chosen
              ? plot
                ? code(plot)
                : stand
                  ? "Stand " + (stand.id + 1)
                  : "Hall plan"
              : "Floor plan"}
          </span>
          <strong>
            {chosen
              ? label(chosen.id, chosen.k)
              : available.toLocaleString("en-GB") + " m² free"}
          </strong>
          <div>
            {stand
              ? stand.size + " m² · " + gb(stand.value)
              : plot
                ? plot.w * plot.d + " m² · " + gb(plot.rate) + "/m²"
                : "Select a stand"}
          </div>
        </div>
        <div className="salesLegend">
          <div>Sold</div>
          <div>For sale</div>
          <div>Facilities</div>
        </div>
        <button onClick={build}>
          <LayoutGrid size={16} />
          Build & edit
        </button>
      </div>
    </div>
  );
}
