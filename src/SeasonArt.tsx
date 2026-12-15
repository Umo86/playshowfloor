import React from "react";
import type { Season } from "./engine/calendar";

// A miniature exhibition district printed on the season ticket.
export function SeasonArt({ season }: { season: Season }) {
  const autumn = season === "Autumn";
  const a = autumn ? "#ff944b" : "#b7ec6a",
    b = autumn ? "#ffce72" : "#ffe195",
    c = autumn ? "#bf5141" : "#ff9fc4",
    shadow = autumn ? "#864148" : "#236560";
  return (
    <svg className="seasonArt" viewBox="0 0 420 178" aria-hidden="true">
      <defs>
        <linearGradient id="dusk" x1="0" x2="0.25" y1="0" y2="1">
          <stop stopColor={autumn ? "#ffad67" : "#a5eee1"} />
          <stop offset="1" stopColor={autumn ? "#ed6854" : "#5689db"} />
        </linearGradient>
        <linearGradient id="glass" x1="0" x2=".65" y1="0" y2=".9">
          <stop stopColor="#83e0e4" />
          <stop offset="1" stopColor="#294479" />
        </linearGradient>
      </defs>
      <circle cx="265" cy="117" r="106" fill="url(#dusk)" />
      <circle
        cx="265"
        cy="117"
        r="114"
        stroke="#ffffff35"
        fill="none"
        strokeDasharray="2 5"
      />
      <circle cx="300" cy="62" r="33" fill={autumn ? "#ffefae" : "#ffffd4"} />
      <g fill="#fff" opacity=".52" className="seasonCloud">
        <path d="M117 54h106q-6-9-22-7-14-21-30-2-16-6-23 6Z" />
        <path d="M307 40h94q-6-7-23-6-9-16-26-5-18-2-25 8Z" />
      </g>
      <g fill="none" stroke="#233356" strokeWidth="1.7" strokeLinecap="round">
        <path d="M242 37q4-1 6 3 1-4 6-4M262 27q4-1 6 3 1-4 6-4M279 49q3-1 5 2 2-3 5-3" />
      </g>
      {[34, 52, 28, 68, 39, 52, 32, 42, 28, 52, 62, 40, 76, 30, 52].map(
        (h, i) => (
          <g
            key={i}
            transform={"translate(" + (83 + i * 22) + " " + (135 - h) + ")"}
          >
            <path
              d={"M0 0h20v" + h + "H0Z"}
              fill={i % 2 ? "#35446c" : "#435985"}
            />
            <rect x="3" y="-4" width="12" height="4" fill="#374465" />
            <path
              d="M4 5v22M10 5v22M16 5v22"
              stroke={i % 3 ? "#91afcd" : "#fac68b"}
              opacity=".68"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
          </g>
        ),
      )}
      <path d="M16 148 198 96l221 41v41H0Z" fill="#2d405d" />
      <path d="m52 150 148-42 214 34-141 36H181Z" fill="#4e6682" />
      <path d="M97 149 209 114l171 32-105 32h-19Z" fill="#9eafbd" />
      <path d="m104 136 144 24 109-25-139-16Z" fill="#202948" opacity=".48" />
      <g>
        <path d="m116 89 129 19v50l-129-23Z" fill="#dae5e8" />
        <path d="m245 108 97-33v55l-97 28Z" fill="#7d91af" />
        <path d="m119 112 126 21v21l-126-22Z" fill="url(#glass)" />
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            stroke="#2b4169"
            strokeWidth="2.5"
            d={"M" + (120 + 13 * i) + " " + (112 + i * 2.2) + "v21"}
          />
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            stroke="#36496b"
            strokeWidth="6"
            d={"M" + (253 + 12 * i) + " " + (106 - i * 3.9) + "v44"}
          />
        ))}
        <path d="m111 86 134 21 102-33-134-17Z" fill="#f5f4ea" />
        <path d="m111 86 134 21v20l-134-21Z" fill="#4b69a1" />
        <path d="m245 107 102-33v20l-102 33Z" fill="#314775" />
        <path
          d="m111 86 134 21 102-33"
          fill="none"
          stroke={a}
          strokeWidth="4"
        />
        {Array.from({ length: 3 }, (_, i) => (
          <path
            key={i}
            d={
              "M" +
              (143 + i * 29) +
              " " +
              (85 + i * 4.5) +
              "l73-21 18 2.4-72 22Z"
            }
            fill="#a1bed3"
          />
        ))}
        <g transform="matrix(1 .16 0 1 128 102)" fill="#fff">
          <path d="M0-9h10v3H0Zm0 5h7v3H0Z" fill={a} />
          <text
            x="14"
            fontSize="11"
            fontFamily="Arial, sans-serif"
            fontWeight="900"
            letterSpacing="1.5"
          >
            SHOW FLOOR
          </text>
        </g>
        <path d="m158 122 41 7v21l-41-8Z" fill="#192845" />
        <path d="m166 126 24 5v17l-24-4Z" fill="#ffe3a3" />
        <path d="m178 129v17" stroke="#2d405d" strokeWidth="2" />
        <path d="m143 122 15-6 58 10-15 7Z" fill="#fff9dc" />
        <path d="m143 122 58 11v5l-58-11Z" fill={a} />
        <path d="m201 133 15-7v5l-15 7Z" fill={shadow} />
        {[0, 1, 2].map((i) => (
          <g
            key={i}
            transform={"translate(" + (267 + i * 27) + " " + (78 - i * 8) + ")"}
          >
            <path
              d="M0 14v-29"
              fill="none"
              stroke="#eaf7ff"
              strokeWidth="1.5"
            />
            <path
              className="seasonFlag"
              d="M1-15 19-12 1-6Z"
              fill={[a, c, b][i]}
            />
          </g>
        ))}
      </g>
      {[
        [86, 145, 1],
        [109, 151, 0.68],
        [60, 150, 0.68],
        [342, 147, 0.7],
        [369, 143, 1],
        [316, 158, 0.73],
        [288, 170, 0.54],
        [118, 167, 0.56],
      ].map(([x, y, s], i) => (
        <g
          key={i}
          transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
        >
          <ellipse rx="14" ry="3" fill="#152a4c" opacity=".6" />
          <rect x="-2" y="-22" width="4" height="23" fill="#71434a" />
          <ellipse cy="-29" rx="15" ry="21" fill={shadow} />
          <ellipse cx="3" cy="-32" rx="14" ry="19" fill={[a, c, b][i % 3]} />
          <ellipse
            cx="7"
            cy="-37"
            rx="8"
            ry="11"
            fill="#ffffcf"
            opacity=".32"
          />
        </g>
      ))}
      {[
        [150, 155],
        [158, 157],
        [170, 149],
        [191, 164],
        [202, 162],
        [214, 156],
        [247, 170],
        [261, 167],
        [302, 151],
        [310, 148],
      ].map(([x, y], i) => (
        <g key={i} transform={"translate(" + x + " " + y + ")"}>
          <path d="M0 0v-4m3 4v-4" stroke="#202844" strokeWidth="1.6" />
          <rect
            x="-1"
            y="-10"
            width="5"
            height="7"
            rx="2"
            fill={[c, b, a, "#e7faff"][i % 4]}
          />
          <circle
            cx="1.5"
            cy="-12"
            r="2.1"
            fill={i % 3 ? "#ffc592" : "#874737"}
          />
        </g>
      ))}
    </svg>
  );
}
