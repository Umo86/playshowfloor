import React, { useState } from "react";
import { types, dateInfo } from "./data/config";
import { venues } from "./data/venues";
import { calendarDate, calendarWeeks } from "./engine/calendar";
import { runningCosts, total } from "./engine/accounts";
import { hire, type Game } from "./engine/game";
import { capacity } from "./engine/formulas";
import { edit } from "./store";

const cost = (amount: number) =>
  "£" + Math.round(amount).toLocaleString("en-GB");
export function Julie() {
  return (
    <svg
      className="julie"
      viewBox="0 0 100 100"
      role="img"
      aria-label="Julie, your show producer"
    >
      <circle cx="50" cy="50" r="48" fill="#ffbf3c" />
      <path
        d="M17 56Q9 20 40 12Q73 3 78 32Q92 36 88 55T70 80H31Q2 77 17 56Z"
        fill="#282226"
      />
      <path d="M14 98Q14 78 42 74L62 74Q86 77 89 98Z" fill="#243cbb" />
      <path d="M41 64V78Q51 88 61 78V64" fill="#b06547" />
      <path
        d="m30 77 13 21m29-21L59 98"
        fill="none"
        stroke="#fff4d9"
        strokeWidth="5"
      />
      <g className="julieHead">
        <path
          d="M26 39Q36 22 68 30Q82 39 75 60Q72 75 55 76Q28 77 26 54Z"
          fill="#df8b58"
        />
        <ellipse cx="25" cy="54" rx="7" ry="9" fill="#df8b58" />
        <path d="M23 43q8-2 12-14 5 12 34 8l4-11-45-6Z" fill="#272126" />
        <path d="M16 35Q17 10 41 7Q68 5 74 26L52 32Z" fill="#2947cf" />
        <path
          d="M14 35Q54 22 80 25Q90 25 89 29Q88 35 57 36Q39 35 14 39Z"
          fill="#17277f"
        />
        <path d="m36 18 5-3v9l-5 3zm7-1 5-3v9l-5 3z" fill="#fff7e9" />
        <g fill="none" stroke="#332322" strokeWidth="2.5" strokeLinecap="round">
          <path d="M36 45q5-4 10-1M63 43q4-2 8 1" />
        </g>
        <g className="julieEyes" fill="#262126">
          <ellipse cx="43" cy="52" rx="2.5" ry="3.75" />
          <ellipse cx="66" cy="51" rx="2.5" ry="3.75" />
        </g>
        <path
          d="m55 51 2 6h-4"
          fill="none"
          stroke="#aa5135"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
        <path d="M45 61q10 2 18-1Q53 75 45 61" fill="#fff9e7" />
        <path
          d="M16 33Q11 43 15 54"
          fill="none"
          stroke="#2a2926"
          strokeWidth="5"
        />
        <rect x="12" y="43" width="13" height="21" rx="6" fill="#222328" />
        <rect x="13" y="46" width="7" height="14" rx="3" fill="#ff5527" />
        <path
          d="M18 60Q24 71 40 67"
          fill="none"
          stroke="#262328"
          strokeWidth="2.8"
        />
        <rect x="36" y="63.5" width="10" height="6" rx="3" fill="#262328" />
      </g>
    </svg>
  );
}

export function Producer({ g }: { g: Game }) {
  const [open, ask] = useState(false);
  const [previous, remember] = useState<Partial<Game> | null>(null);
  const n = g.step,
    soldArea = capacity(g.gross),
    t = types[g.type],
    deposit = hire(g) / 4;
  const peak = calendarWeeks(g.season)
    .filter((w) => dateInfo(w) === "Peak")
    .sort((a, b) => Math.abs(a - g.date) - Math.abs(b - g.date))[0];
  const active = [0, 1, 2]
    .filter((d) => !g.team.some((p) => p.dep === d))
    .map((i) => ["Sales", "Marketing", "Operations"][i]);
  const recommend = [
    Math.round((t.public ? 115000 : 100000) / 5000) * 5000,
    Math.min(250000, Math.ceil((35000 + soldArea * 45) / 5000) * 5000),
    18000,
  ];
  const before = (
    n === 4 ? g.date === peak : g.budgets.every((v, i) => v === recommend[i])
  )
    ? previous
    : null;
  const after = g.cash - deposit;
  const data = [
    {
      line: g.replacement
        ? "The board dismissed the previous director. Name their successor. Your team, show and bookings stay with you."
        : "Split 100 points to shape how you lead.",
      q: "What does my avatar change?",
      answer:
        "Your look appears in the office and on your pass. Pick two specialities in Customise character. Your 100 points affect the whole team. Your working style is fixed once you start.",
    },
    {
      line: "Swap people or tap Traits to split each person’s 100 points.",
      q: "What can lead to an HR complaint?",
      answer:
        "High drive helps someone hit targets. Low empathy and composure can lead to conflict, especially in overtime. At 100 pressure, HR investigates. Repeat misconduct can cost anyone their job, including you.",
    },
    {
      line:
        "Hello, " +
        (g.player.trim().split(/\s+/)[0] || "Director") +
        ". Pick a show name people will remember. Your logo and colours go on the pass and around the hall.",
      q: "How do I brand the show?",
      answer:
        "Try a bold mark that reads from the other side of an aisle. Choose your colours first, then make a logo below. Your company logo stays separate.",
    },
    {
      line: t.public
        ? "A public show earns ticket income. Keep an eye on the ticket price in Finance, because higher prices lower attendance."
        : "Trade visitors enter free. Your main income comes from selling stands to exhibitors.",
      q: "Which show should I choose?",
      answer:
        "Construction is a good first run at £350 per m². Garden festival starts at £265 per m², with ticket sales on top. You set individual stand rates in Floor plan.",
    },
    {
      line:
        venues[g.venue].city +
        " gives us " +
        soldArea.toLocaleString("en-GB") +
        " m² to sell. " +
        cost(deposit) +
        " is due when we book.",
      q: "Which week draws a crowd?",
      answer:
        dateInfo(g.date) === "Peak"
          ? "Good pick. This peak week adds 8% to turnout."
          : "A peak week adds 8% to turnout. A rival expo cuts it by 18% and a holiday cuts it by 12%.",
    },
    {
      line: active.length
        ? "We’re missing " +
          active.join(", ") +
          ". Choose Edit team to cover those jobs."
        : "After the deposit we’ll have " +
          cost(after) +
          ". Wages and overheads will cost " +
          cost(total(runningCosts(g))) +
          " a week.",
      q: "How should I split the budget?",
      answer:
        "For this hall I’d start with " +
        cost(recommend[0]) +
        " for Marketing, " +
        cost(recommend[1]) +
        " for Operations and " +
        cost(recommend[2]) +
        " for Sales. You can adjust them later in Finance.",
    },
  ][n];
  function apply() {
    if (before) {
      edit(before);
      remember(null);
      return;
    }
    remember(n === 4 ? { date: g.date } : { budgets: [...g.budgets] });
    edit(n === 4 ? { date: peak } : { budgets: recommend });
  }
  return (
    <div className="producer">
      <Julie />
      <div>
        <b>
          Julie <span>Show producer</span>
        </b>
        <p>{data.line}</p>
        <button
          className="askJulie"
          aria-expanded={open}
          aria-controls="producerAdvice"
          onClick={() => ask(!open)}
        >
          {open ? "Hide advice" : data.q}
          <i aria-hidden="true">{open ? "−" : "+"}</i>
        </button>
        <div id="producerAdvice" hidden={!open}>
          <p>{data.answer}</p>
          {(before || (n === 4 && dateInfo(g.date) !== "Peak") || n === 5) && (
            <button type="button" className="adviceAction" onClick={apply}>
              {before
                ? "Undo suggestion"
                : n === 4
                  ? "Use " + calendarDate(peak)
                  : "Apply budget"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
