import React from "react";
import { offers } from "./data/editions";
import { sell } from "./engine/deals";
import { type Game } from "./engine/game";
import { edition, update } from "./store";
import { gb } from "./Setup";
export function Commercial({ g }: { g: Game }) {
  return (
    <>
      <p>
        One contract per week. Fees and delivery costs settle immediately. Your
        regular sponsorship income stays in the forecast.
      </p>
      <b>
        {Math.floor(g.regs).toLocaleString("en-GB")} registrations ·{" "}
        {gb(g.deals.reduce((v, i) => v + offers[i].fee - offers[i].cost, 0))}{" "}
        net earned
      </b>
      {offers.map((a, i) => (
        <div className="line" key={i}>
          <h3>{a.title}</h3>
          <b>{a.partner}</b>
          <p>{a.detail}</p>
          <small>
            {gb(a.fee)} fee − {gb(a.cost)} cost · {gb(a.fee - a.cost)} net
          </small>
          {g.deals.includes(i) ? (
            <b>Signed</b>
          ) : g.regs < a.minimum ? (
            <p>
              Available at {a.minimum.toLocaleString("en-GB")} registrations.
            </p>
          ) : g.lastDeal === g.week ? (
            <p>Sales can take another deal next week.</p>
          ) : (
            <button onClick={() => update((s) => sell(s, i, edition))}>
              Sign contract
            </button>
          )}
        </div>
      ))}
    </>
  );
}
