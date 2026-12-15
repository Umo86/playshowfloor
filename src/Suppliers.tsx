import React, { useState } from "react";
import { type Game } from "./engine/game";
import { supplierQuotes, supplierSelection } from "./engine/suppliers";
import { rule } from "./engine/director";
import { gb } from "./Setup";
import { Check } from "./Icons";
import { ui, update } from "./store";
import "./suppliers.css";

const difference = (amount: number) =>
  amount > 0
    ? gb(amount) + " saved"
    : amount < 0
      ? gb(-amount) + " extra"
      : "On budget";

export function Suppliers({ g }: { g: Game }) {
  const options = supplierQuotes(g);
  const [picks, pick] = useState(() => options[0].lines.map(() => 0));
  const { quote, choice } = supplierSelection(g, picks);
  return (
    <div className="bidSheet">
      <p>
        Choose one supplier for each job. Your operations budget covers{" "}
        {gb(quote.allowance)}.
      </p>
      {options[0].lines.map((line, i) => (
        <fieldset key={line.label}>
          <legend>{line.label}</legend>
          <div>
            {options.map(({ lines }, j) => (
              <button
                key={j}
                aria-pressed={picks[i] === j}
                onClick={() => pick(picks.map((v, k) => (k === i ? j : v)))}
              >
                <b>{lines[i].company}</b>
                <strong>
                  {gb(lines[i].cost)}
                  {picks[i] === j && <Check size={16} />}
                </strong>
                <small>{lines[i].detail}</small>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="bidTotal">
        <div>
          <b>{gb(quote.total)} total</b> · {difference(choice.cash)}
        </div>
        <button
          onClick={() => {
            update((s) => rule(s, picks[0], picks));
            ui({ panel: "", speed: 0 });
          }}
        >
          Book suppliers
        </button>
      </div>
    </div>
  );
}

export function Contracts({ g }: { g: Game }) {
  const job = g.rulings.find((r) => r.contract)?.contract;
  const event = g.rulings.find((r) => r.kind === "programme");
  if (!job && !event) return null;
  return (
    <details className="signedQuotes">
      <summary>Suppliers & programme</summary>
      {job && (
        <>
          <b>
            {gb(job.total)} booked · {difference(job.allowance - job.total)}
          </b>
          {job.lines.map((l) => (
            <div key={l.label}>
              <span>
                {l.label}
                <small>{l.company}</small>
              </span>
              <b>{gb(l.cost)}</b>
            </div>
          ))}
        </>
      )}
      {event && (
        <p>
          <b>{event.label}</b>
          <br />
          {event.outcome}
        </p>
      )}
    </details>
  );
}
