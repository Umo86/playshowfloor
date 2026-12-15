import React from "react";
import { ArrowRight, FolderOpen } from "./Icons";
import type { Game } from "./engine/game";
import { sound } from "./Pat";
import { panel, ui, edit } from "./store";
import { Expo } from "./Expo";

import { Wordmark } from "./Wordmark";
import { onWebsite } from "./players";
function Speaker({ on }: { on: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 9h4l5-5v16l-5-5H3Z" />
      <path d={on ? "M16 8q3 4 0 8M19 5q6 7 0 14" : "m16 9 6 6m0-6-6 6"} />
    </svg>
  );
}
function TicketMark() {
  return (
    <svg
      viewBox="0 0 41 32"
      width="40"
      height="31"
      aria-hidden="true"
      fill="var(--signal)"
    >
      <path d="M0 10 16 0v22L0 32zM14 10 30 0v22L14 32zM28 10 40 2v22L28 32z" />
      <path d="M13 7v18m14-18v18" stroke="var(--stock)" strokeWidth="2.5" />
    </svg>
  );
}

export function TitleScreen({ g, quick }: { g: Game; quick: () => void }) {
  return (
    <div className="poster">
      <div className="posterNav">
        <div className="posterTag">
          <TicketMark />
          Exhibition Tycoon
        </div>
        <div className="posterUtility">
          {onWebsite && (
            <a className="playerLink" href="/#account">
              Players
            </a>
          )}
          <button
            aria-label={g.sound ? "Mute sound" : "Enable sound"}
            title={g.sound ? "Mute sound" : "Enable sound"}
            aria-pressed={g.sound}
            onClick={() => {
              if (!g.sound) sound();
              ui({ g: { ...g, sound: !g.sound } });
            }}
          >
            <Speaker on={g.sound} />
          </button>
          <button onClick={() => panel("Files")}>
            <FolderOpen size={19} />
            Files
          </button>
        </div>
      </div>
      <div className="posterContent">
        <h1 aria-label="Show Floor">
          <Wordmark />
        </h1>
        <div className="posterScene" aria-hidden="true">
          <div className="sunPrint"></div>
          <Expo low={g.low} />
        </div>
        <div className="posterActions">
          <p>Sell stands, land a sponsor and turn a profit on your show.</p>
          <div>
            <button
              className="admit"
              onClick={() => {
                edit({ simple: true, step: 0 });
                ui({ home: false });
              }}
            >
              Play free <ArrowRight size={24} />
            </button>
            <button className="quick" onClick={quick}>
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M13 1 3 14h7L8 23l13-15h-8l3-7Z" />
              </svg>
              Quick build
            </button>
          </div>
        </div>
      </div>
      <div className="ticketEdge">
        <span>Spring {g.year}</span>
        <svg
          viewBox="0 0 31 12"
          width="31"
          height="12"
          fill="var(--signal)"
          aria-hidden="true"
        >
          <path d="M0 0h6l5 6-5 6H0l5-6zm10 0h6l5 6-5 6h-6l5-6zm10 0h6l5 6-5 6h-6l5-6z" />
        </svg>
        <span>Autumn {g.year}</span>
        <i aria-hidden="true" />
      </div>
    </div>
  );
}
