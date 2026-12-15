import React from "react";
import { skin, hair, colours } from "./data/config";
import { avatar } from "./models";
export function Portrait({ id, look }: { id: number; look?: number[] }) {
  const a = look?.length ? look : avatar(Math.max(id, 0));
  const shirt = colours[a[5]],
    locks = hair[a[2]],
    face = skin[a[1]];
  return (
    <svg
      className="portrait"
      width="36"
      height="36"
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="24"
        fill={["#f7c25e", "#cdd2f4", "#f1b7b0", "#b3d9d2"][a[0]]}
      />
      <path d="M5 44Q7 33 24 33T43 44Q24 53 5 44" fill={shirt} />
      <path
        d="M15 36L22 47M33 36L26 47"
        stroke={colours[a[8]]}
        strokeWidth="2"
      />
      {a[3] === 1 && !a[7] && <circle cx="25" cy="6" r="6" fill={locks} />}
      <rect x="9" y="8" width="30" height="29" rx="13" fill={face} />
      {a[3] !== 3 && !a[7] && (
        <path d="M8 25Q3 5 23 5Q44 4 40 25L35 18L22 13L12 18Z" fill={locks} />
      )}
      {a[3] === 2 &&
        !a[7] &&
        [0, 1, 2, 3, 4].map((i) => (
          <circle
            key={i}
            cx={10 + i * 7}
            cy={8 + (i - 2) ** 2 * 1.75}
            r={5}
            fill={locks}
          />
        ))}
      {a[7] === 1 ? (
        <path
          fill={shirt}
          fillRule="evenodd"
          d="M5 33Q4 5 24 5T43 33L24 42ZM11 21Q11 34 24 35Q37 33 37 21L24 12Z"
        />
      ) : a[7] > 1 ? (
        <>
          <path d="M8 17Q8 3 24 3T40 17Z" fill={shirt} />
          <rect
            x="8"
            y="14"
            width={a[7] === 2 ? 37 : 32}
            height="4"
            rx="2"
            fill={shirt}
          />
        </>
      ) : null}
      <g fill="#251f1e">
        <ellipse cx="17" cy="23" rx="1.5" ry="2" />
        <ellipse cx="31" cy="23" rx="1.5" ry="2" />
        {a[6] === 1 && (
          <g fill="none" stroke="#24222b" strokeWidth="1.6">
            <circle cx="17" cy="23" r="5.4" />
            <circle cx="31" cy="23" r="5.4" />
            <path d="M22 23h4" />
          </g>
        )}
        {a[4] === 2 &&
          [13, 16, 32, 35].map((i) => <circle key={i} cx={i} cy="28" r=".8" />)}
      </g>
      <path
        d={a[4] === 1 ? "M20 30H28" : "M20 29Q24 33 28 29"}
        stroke="#532826"
        strokeWidth="1.55"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
