import React from "react";
export function Wordmark() {
  return (
    <svg
      className="showType"
      viewBox="0 0 423 237"
      role="img"
      aria-label="Show Floor"
      fill="currentColor"
    >
      <g transform="translate(21 0) skewX(-5)" fillRule="evenodd">
        <path d="M85 37H52V32Q52 23 43 23T34 31C34 39 43 41 57 47C79 56 86 64 86 82Q86 117 43 117Q0 117 0 81V76H34V82Q34 94 44 94T54 85C54 77 46 74 29 67C9 59 1 51 1 34Q1 0 43 0T85 34Z" />
        <path d="M90 2H125V43H142V2H177V115H142V71H125V115H90Z" />
        <path d="M181 42Q181 0 226 0T271 42V75Q271 117 226 117T181 75ZM216 37V80Q216 92 226 92T236 80V37Q236 25 226 25T216 37Z" />
        <path d="M272 2H306L312 70L321 2H352L361 70L367 2H402L383 115H344L336 55L328 115H290Z" />
        <g transform="translate(0 120)" fill="var(--signal)">
          <path d="M1 2H68V29H34V48H65V74H34V115H1Z" />
          <path d="M72 2H105V88H137V115H72Z" />
          {[140, 227].map((x) => (
            <path
              key={x}
              transform={"translate(" + x + " 0)"}
              d="M0 42Q0 0 41.5 0T83 42V75Q83 117 41.5 117T0 75ZM33 36V81Q33 92 41.5 92T50 81V36Q50 25 41.5 25T33 36Z"
            />
          ))}
          <path d="M314 2H361Q399 2 399 38Q399 59 382 66L402 115H366L351 73H347V115H314ZM347 26V51H353Q366 51 366 38T353 26Z" />
        </g>
      </g>
    </svg>
  );
}
