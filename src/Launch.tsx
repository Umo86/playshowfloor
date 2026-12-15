import React from "react";
import { ArrowLeft, ArrowRight, Check } from "./Icons";
import { types } from "./data/config";
import { showTypes } from "./data/entitlements";
import { venues } from "./data/venues";
import { capacity } from "./engine/formulas";
import { forecast, hire, sign, type Game } from "./engine/game";
import { edit, ui, update } from "./store";
import "./launch.css";

const money = (amount: number) =>
  "£" + Math.round(amount).toLocaleString("en-GB");

export function standRates(type: number) {
  const base = types[type].reference;
  const step = Math.round((base * 0.15) / 5) * 5;
  const value = type === 0 ? 325 : type === 3 ? 260 : base - step;
  return [
    { label: "Value", price: value },
    { label: "Standard", price: base },
    { label: "Premium", price: base + step },
  ];
}

function VenuePrint({ garden }: { garden: boolean }) {
  return (
    <svg className="launchPrint" viewBox="0 0 280 185" aria-hidden="true">
      <circle cx="150" cy="86" r="78" fill="#ffbe33" />
      <path d="M12 117 134 70l135 47-126 64Z" fill="#182987" />
      <path d="M12 111 134 64l135 47-126 64Z" fill="#b8c8fd" />
      <path d="m126 141 22-11 47 19-22 11z" fill="#fffdf6" />
      <g fill="#fffdf6">
        <path d="m45 73 91 32v40l-91-33z" />
        <path d="m136 105 89-36v40l-89 36z" fill="#8099ed" />
        <path d="m45 73 89-34 91 30-89 36z" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d="m54 71 75-28 13 4-75 29z"
            transform={"translate(" + i * 22 + " " + i * 7.5 + ")"}
            fill="#d1dcff"
          />
        ))}
      </g>
      <path d="m45 73 91 32v8L45 81Z" fill="#f34722" />
      <path d="m136 105 89-36v8l-89 36z" fill="#ba301c" />
      <path d="M54 91l73 26v25l-73-27zm90 26 73-30v25l-73 30Z" fill="#14247f" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path
            d="M63 95v24"
            stroke="#fffdf6"
            strokeWidth="3"
            transform={"translate(" + i * 18 + " " + i * 6.4 + ")"}
          />
          <path
            d="M153 113v25"
            stroke="#8099ed"
            strokeWidth="3"
            transform={"translate(" + i * 18 + " " + i * -7.4 + ")"}
          />
        </g>
      ))}
      <path d="m65 56 63-25 13 5-63 25z" fill="#596dd7" />
      <path d="m78 61 63-25v9L78 70z" fill="#182987" />
      {garden ? (
        [
          [37, 110],
          [227, 120],
          [206, 133],
        ].map(([x, y]) => (
          <g key={x} transform={"translate(" + x + " " + y + ")"}>
            <path d="M0 0v-20" stroke="#1c1b1b" strokeWidth="4" />
            <ellipse rx="12" ry="21" cy="-28" fill="#137453" />
            <ellipse rx="8" ry="17" cx="-4" cy="-30" fill="#76cd76" />
          </g>
        ))
      ) : (
        <g stroke="#1c1b1b" strokeWidth="3" fill="none" strokeLinejoin="round">
          <path d="M204 57V24h8v36m-75-36h110v-7h-82zm53-7 18-13 16 13m-66 7v16" />
          <path d="M153 40h10v8h-10zM228 24h14v9h-14z" fill="#f34722" />
        </g>
      )}
      {[
        [86, 140],
        [96, 138],
        [175, 139],
        [156, 155],
      ].map(([x, y], i) => (
        <g key={x} transform={"translate(" + x + " " + y + ")"}>
          <path d="M0 0v-9" stroke="#182987" strokeWidth="3" />
          <rect
            x="-3"
            y="-12"
            width="6"
            height="8"
            rx="2"
            fill={i % 2 ? "#ef431e" : "#ffbe33"}
          />
          <circle r="2.8" cy="-14" fill="#1c1b1b" />
        </g>
      ))}
    </svg>
  );
}

export function Launch({ g }: { g: Game }) {
  const venue = venues[g.venue];
  const rate = types[g.type].reference;
  const defaultName = (type: number) =>
    type === 3 ? "Garden Weekend" : "Build North";
  const rent = hire(g);
  const space = capacity(g.gross);
  const projection = Math.round(forecast(g).profit);
  return (
    <div className="launchScreen">
      <div className="launchTicket">
        <aside className="launchStub">
          <small>
            {g.season} {g.year} · {g.days} days
          </small>
          <VenuePrint garden={g.type === 3} />
          <strong>{venue.name}</strong>
          <span>
            {venue.city} · {space.toLocaleString("en-GB")} m² to sell
          </span>
          <div className="launchBarcode" aria-hidden="true" />
        </aside>
        <form
          className="launchForm"
          onSubmit={(e) => {
            e.preventDefault();
            if (!g.name.trim()) return;
            update(sign);
            ui({ speed: 0 });
          }}
        >
          <div className="launchNav">
            <button type="button" onClick={() => ui({ home: true })}>
              <ArrowLeft size={16} /> Back
            </button>
            <button
              type="button"
              onClick={() => edit({ simple: false, step: 0 })}
            >
              Full setup
            </button>
          </div>
          <h1>Plan your show</h1>
          <fieldset>
            <legend>Show type</legend>
            <div className="launchOptions">
              {showTypes.map((i) => {
                const t = types[i],
                  active = g.type === i;
                return (
                  <button
                    type="button"
                    key={i}
                    aria-label={t.name}
                    aria-pressed={active}
                    onClick={() => {
                      if (active) return;
                      edit({
                        type: i,
                        price: t.reference,
                        name:
                          g.name === defaultName(g.type)
                            ? defaultName(i)
                            : g.name,
                      });
                    }}
                  >
                    <b>{t.name}</b>
                    <span>
                      {t.public ? "Paid entry" : "Trade · free entry"}
                    </span>
                    {active && <Check size={15} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label>
            Show name
            <input
              type="text"
              value={g.name}
              maxLength={35}
              placeholder="Name your show"
              required
              onChange={(e) => edit({ name: e.target.value })}
            />
          </label>
          <fieldset>
            <legend>Stand price per m²</legend>
            <div className="launchOptions">
              {standRates(g.type).map(({ label, price }) => (
                <button
                  type="button"
                  key={label}
                  aria-pressed={price === g.price}
                  onClick={() => edit({ price })}
                >
                  <b>{money(price)}</b>
                  <span>{label}</span>
                  {price === g.price && <Check size={15} />}
                </button>
              ))}
            </div>
            <p aria-live="polite">
              {g.price < rate
                ? "Lower prices help your team sell more space."
                : g.price > rate
                  ? "Earn more per stand, but expect fewer buyers."
                  : "A balanced price. You can change it later."}
            </p>
            <div
              className="launchForecast"
              role="status"
              data-loss={projection < 0}
            >
              <span>
                {projection < 0 ? "Projected loss" : "Projected profit"}
              </span>
              <b>{money(Math.abs(projection))}</b>
            </div>
          </fieldset>
          <div className="launchPay">
            <div>
              <b>{money(rent / 4)} deposit</b>
              <span>{money(rent)} total hire</span>
            </div>
            <button type="submit" disabled={!g.name.trim()}>
              Book venue <ArrowRight size={18} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
