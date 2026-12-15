import React, { useId, useState } from "react";
import { skin, hair, colours } from "./data/config";
import { avatar } from "./models";

// A small printed portrait for passes, the roster and the non-WebGL view.
// Draw the selected illustration underneath so an unavailable crop falls back.
export function Portrait({
  id,
  look,
  photo = "",
}: {
  id: number;
  look?: number[];
  photo?: string;
}) {
  const a = look?.length ? look : avatar(Math.max(id, 0));
  const shirt = colours[a[5]],
    locks = hair[a[2]],
    face = skin[a[1]];
  const guid = useId().replace(/[^a-z0-9]/gi, "");
  const [failed, skip] = useState("");
  const print = !!photo && failed !== photo;
  const url = (s: string) => "url(#" + guid + s + ")";
  return (
    <svg
      className="portrait"
      width="36"
      height="36"
      viewBox="0 0 48 48"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={guid + "all"}>
          <circle cx="24" cy="24" r="24" />
        </clipPath>
        <clipPath id={guid + "face"}>
          <ellipse cx="24" cy="19.5" rx="16.6" ry="17.4" />
        </clipPath>
        <linearGradient id={guid + "shade"} x2=".35" y2="1">
          <stop stopColor="white" stopOpacity=".18" />
          <stop offset=".52" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#452325" stopOpacity=".23" />
        </linearGradient>
      </defs>
      <g clipPath={url("all")}>
        <rect
          width="48"
          height="48"
          fill={["#f8c96a", "#bed8e9", "#a4d4c2", "#e9b9c6"][a[0]]}
        />
        <path d="M2 51Q5 35 21 34H27Q43 35 46 51" fill={shirt} />
        <path
          d="M14 35L22 47M34 35L26 47"
          stroke={colours[a[8]]}
          strokeWidth="2.2"
        />
        <path d="M17 35L24 41L31 35" fill={face} />
        <path
          d="M14 35L17 42L23 40L16 35M34 35L31 42L25 40L32 35"
          fill="#fff6da"
        />
        <rect x="20" y="45" width="8" height="7" rx="1" fill="#fffdf5" />
        <g>
          {a[3] === 1 && !a[7] && (
            <circle cx="25.5" cy="5.5" r="6.5" fill={locks} />
          )}
          <path
            d="M8 21C7 9 15 6 24 6S41 10 40 21L38 30H10Z"
            fill={a[3] === 3 ? face : locks}
          />
          {[8.8, 39.2].map((x) => (
            <circle key={x} cx={x} cy="24.8" r="3.2" fill={face} />
          ))}
          <rect x="9" y="7" width="30" height="30" rx="13" fill={face} />
          <rect
            x="9"
            y="7"
            width="30"
            height="30"
            rx="13"
            fill={url("shade")}
          />
          {a[3] !== 3 && !a[7] && (
            <>
              <path
                d={
                  a[3] === 1
                    ? "M8 24Q4 3 24 5Q43 4 40 24L34 15Q25 18 17 13Z"
                    : "M9 23Q1 6 18 6Q38 0 40 17L39 23L33 13Q24 19 12 16Z"
                }
                fill={locks}
              />
              <path
                d="M14 12Q18 7 27 8"
                fill="none"
                stroke="#fff4e1"
                strokeOpacity=".24"
                strokeLinecap="round"
                strokeWidth="2"
              />
            </>
          )}
          {a[3] === 2 &&
            !a[7] &&
            [0, 1, 2, 3, 4].map((i) => (
              <circle
                key={i}
                cx={10 + i * 7}
                cy={8 + (i - 2) ** 2 * 1.75}
                r={5.1}
                fill={locks}
              />
            ))}
          {a[7] === 1 ? (
            <path
              fill={shirt}
              fillRule="evenodd"
              d="M4 33Q4 4 24 4T44 33L24 42ZM10 21Q10 34 24 36Q38 34 38 21L24 12Z"
            />
          ) : a[7] > 1 ? (
            <>
              <path d="M8 17Q8 3 24 3T40 17Z" fill={shirt} />
              <rect
                x="7"
                y="14"
                width={a[7] === 2 ? 38 : 34}
                height="4"
                rx="2"
                fill={shirt}
              />
            </>
          ) : null}
          {[17, 31].map((x) => (
            <g key={x} transform={"translate(" + x + " 23)"}>
              <path
                d="M-2.4 -4Q0 -5.6 2.4 -4"
                fill="none"
                stroke={locks}
                strokeLinecap="round"
                strokeWidth="1.35"
              />
              <ellipse rx="1.94" ry="2.48" fill="#211e22" />
              <circle cx="-.5" cy="-.85" r=".69" fill="#fffdee" />
              <ellipse
                cy="4.3"
                rx="3.45"
                ry="1.6"
                fill="#db5c47"
                opacity=".46"
              />
              {a[4] === 2 && (
                <path
                  d="M-2 4h1m1 1h1m.3-1h1"
                  stroke={locks}
                  strokeWidth=".8"
                />
              )}
            </g>
          ))}
          {a[6] === 1 && (
            <g fill="none" stroke="#263443" strokeWidth="1.65">
              <circle cx="17" cy="23" r="5.55" />
              <circle cx="31" cy="23" r="5.55" />
              <path d="M22 23h4M8 22h3M37 22h3" />
            </g>
          )}
          <path
            d={a[4] === 1 ? "M21 30H27" : "M20.6 29.4Q24 33.8 27.4 29.4"}
            stroke="#522825"
            strokeWidth="1.65"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        {print && (
          <>
            <ellipse cx="24" cy="19.5" rx="18" ry="18.9" fill="#fffaea" />
            <image
              href={photo}
              width="35"
              height="35"
              x="6.5"
              y="2"
              clipPath={url("face")}
              preserveAspectRatio="xMidYMid slice"
              onError={() => skip(photo)}
            />
            <ellipse
              cx="24"
              cy="19.5"
              rx="16.6"
              ry="17.4"
              fill={url("shade")}
            />
          </>
        )}
      </g>
    </svg>
  );
}
