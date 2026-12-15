import { Contracts } from "./Suppliers";
import {
  runningCosts,
  remainingCosts,
  total,
  lines,
  costLabels,
  directorPay,
  deskCapacity,
} from "./engine/accounts";
import { update } from "./store";
import { cashOutlook, collectEarly, earlyOffer } from "./engine/cashflow";
import { followUp } from "./engine/business";
import React from "react";
import { channels, types } from "./data/config.ts";
import { forecast, hire, maxRate, report, type Game } from "./engine/game.ts";
import { standRates } from "./Launch";
import "./finance-simple.css";

type Props = { g: Game; edit: (p: Partial<Game>) => void };
const money = (n: number) =>
  (n < 0 ? "−£" : "£") + Math.round(Math.abs(n)).toLocaleString("en-GB");
const panel: React.CSSProperties = {
  borderTop: "1px solid #d9d6cb",
  paddingTop: 10,
  marginTop: 12,
};
const muted: React.CSSProperties = {
  color: "#635e54",
  fontSize: 12,
  lineHeight: 1.45,
};
const field: React.CSSProperties = { width: 96, maxWidth: "100%" };

function Cashflow({ g, end }: { g: Game; end: number }) {
  const points = g.history.length
    ? g.history.slice(-g.planningWeeks - 1)
    : [g.cash];
  const nowIndex = points.length - 1;
  points[nowIndex] = g.cash;
  const values = [...points, end];
  const min = Math.min(...values, 0),
    max = Math.max(...values, 1);
  const span = Math.max(1, max - min);
  const coords = values.map(
    (v, i) =>
      `${16 + (i / Math.max(1, values.length - 1)) * 408},${104 - ((v - min) / span) * 84}`,
  );
  const todayX = 16 + (nowIndex / Math.max(1, values.length - 1)) * 408;
  const zeroY = 104 - ((0 - min) / span) * 84;
  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <svg
        viewBox="0 0 440 126"
        role="img"
        aria-label={`Cash flow: now ${money(g.cash)}, projected edition close ${money(end)}`}
        style={{
          width: "100%",
          height: 126,
          display: "block",
          overflow: "visible",
        }}
      >
        <line
          x1="16"
          x2="424"
          y1={zeroY}
          y2={zeroY}
          stroke="#b6aea1"
          strokeDasharray="4 4"
        />
        <line
          x1={todayX}
          x2={todayX}
          y1="10"
          y2="106"
          stroke="#888074"
          strokeDasharray="3 4"
        />
        <polyline
          points={coords.join(" ")}
          fill="none"
          stroke="#3045ba"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle
          cx={coords.at(-1)?.split(",")[0]}
          cy={coords.at(-1)?.split(",")[1]}
          r="4"
          fill="#ed5026"
          stroke="#211f20"
          strokeWidth="1"
        />
        <text x="16" y="122" fontSize="10" fill="#635e54">
          Week {g.week || 0}
        </text>
        <text x="424" y="122" textAnchor="end" fontSize="10" fill="#635e54">
          Show close forecast
        </text>
      </svg>
    </div>
  );
}

export function Budgets({ g, edit }: Props) {
  const updateBudget = (i: number, value: number) => {
    const budgets = [...g.budgets];
    const reserved =
      i === 1
        ? (g.rulings.find((r) => r.contract)?.contract?.allowance ?? 0)
        : 0;
    budgets[i] = Math.max(g.spent[i], reserved, value);
    edit({ budgets });
  };
  const updateWeight = (dep: number, channel: number, value: number) => {
    const weights = g.weights.map((row) => [...row]);
    weights[dep][channel] = value;
    edit({ weights });
  };
  const setValue = (key: "price" | "ticket", value: number) =>
    edit(key === "price" ? { price: value } : { ticket: value });
  return (
    <section>
      <h3>Budgets and pricing</h3>
      <p style={muted}>
        Buyers pay up to {money(maxRate(g))}/m². Higher prices attract fewer
        buyers. Your published stands keep their own rates.
      </p>
      <p style={muted}>
        Set the overall pots first. Open a department to move its spend between
        channels; the shares scale the pot and do not add extra cost.
      </p>
      <div style={{ display: "grid", gap: 7 }}>
        {["Marketing", "Operations", "Sales"].map((name, i) => (
          <details
            key={name}
            style={{ borderBottom: "1px solid #e1dfd7", padding: "5px 0" }}
          >
            <summary
              style={{ cursor: "pointer", fontWeight: 650, fontSize: 13 }}
            >
              <span style={{ display: "inline-block", minWidth: 92 }}>
                {name}
              </span>
              {money(g.budgets[i])} allocated
            </summary>
            <div style={{ padding: "7px 2px 3px" }}>
              <label className="row" style={{ flexWrap: "wrap", fontSize: 12 }}>
                Total budget{" "}
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={g.budgets[i]}
                  onChange={(e) =>
                    updateBudget(i, Math.max(0, Number(e.target.value) || 0))
                  }
                  style={field}
                />
                <input
                  aria-label={`${name} total budget slider`}
                  type="range"
                  min={0}
                  max={i === 0 ? 250000 : i === 1 ? 250000 : 100000}
                  step={1000}
                  value={Math.min(
                    g.budgets[i],
                    i === 0 ? 250000 : i === 1 ? 250000 : 100000,
                  )}
                  onChange={(e) => updateBudget(i, Number(e.target.value))}
                  style={{ flex: "1 1 130px", minWidth: 100 }}
                />
              </label>
              <div style={{ display: "grid", gap: 5, marginTop: 8 }}>
                {channels[i].map((channel, j) => (
                  <label
                    key={channel}
                    className="split"
                    style={{ gap: 8, fontSize: 11 }}
                  >
                    <span>{channel}</span>
                    <span
                      style={{ display: "flex", alignItems: "center", gap: 5 }}
                    >
                      <input
                        aria-label={`${channel} allocation`}
                        type="range"
                        min={0}
                        max={100}
                        value={g.weights[i][j]}
                        onChange={(e) =>
                          updateWeight(i, j, Number(e.target.value))
                        }
                        style={{ width: "min(36vw, 150px)" }}
                      />
                      <b style={{ width: 34, textAlign: "right" }}>
                        {Math.round(
                          (g.weights[i][j] /
                            Math.max(
                              1,
                              g.weights[i].reduce((a, b) => a + b, 0),
                            )) *
                            100,
                        )}
                        %
                      </b>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
      <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
        <label>
          Stand price (£/sqm){" "}
          <input
            type="number"
            min={100}
            max={1000}
            step={10}
            value={g.price}
            onChange={(e) =>
              setValue(
                "price",
                Math.min(1000, Math.max(100, Number(e.target.value) || 100)),
              )
            }
            style={field}
          />
        </label>
        {types[g.type].public && (
          <label>
            Ticket price (£){" "}
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={g.ticket}
              onChange={(e) =>
                setValue("ticket", Math.max(0, Number(e.target.value) || 0))
              }
              style={field}
            />
          </label>
        )}
      </div>
    </section>
  );
}

function MoneyControl({
  label,
  value,
  step,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="moneyControl" role="group" aria-label={label}>
      <b>{label}</b>
      <button
        type="button"
        aria-label={"Decrease " + label.toLowerCase()}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        −
      </button>
      <output>{money(value)}</output>
      <button
        type="button"
        aria-label={"Increase " + label.toLowerCase()}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        +
      </button>
    </div>
  );
}

export function Finance({ g, edit }: Props) {
  const fc = forecast(g);
  const outlook = cashOutlook(g);
  const full = <FullFinance g={g} edit={edit} fc={fc} outlook={outlook} />;
  if (!g.simple) return full;
  const { income, costs, profit } = fc;
  const { next, bill } = outlook;
  const loss = profit < 0;
  return (
    <div className="showMoney">
      <div className="moneyForecast" data-loss={loss}>
        <div aria-live="polite" aria-atomic="true">
          <span>{loss ? "Projected loss" : "Projected profit"}</span>
          <strong>{money(profit)}</strong>
        </div>
        <div className="moneyTotals">
          <div>
            <span>Income</span>
            <b>{money(income)}</b>
          </div>
          <div>
            <span>Costs</span>
            <b>{money(costs)}</b>
          </div>
        </div>
      </div>
      <div className="moneyCash">
        <div>
          Cash now <b>{money(g.cash)}</b>
        </div>
        {next > 0 && (
          <small>
            Venue payment of {money(bill)} due in week {next}
          </small>
        )}
      </div>
      <div className="moneyPrice">
        <b>{g.customPlan ? "New stands" : "Stand price"}</b>
        <b>{money(g.price)}/m²</b>
      </div>
      <div
        className="moneyRates"
        role="group"
        aria-label="Stand price per square metre"
      >
        {standRates(g.type).map(({ label, price }) => (
          <button
            type="button"
            key={label}
            aria-pressed={price === g.price}
            onClick={() => edit({ price })}
          >
            {label}
            <b>{money(price)}</b>
          </button>
        ))}
      </div>
      <small>
        {g.customPlan
          ? "Published stands keep their prices. Change them in Build show → Floor plan."
          : "Higher prices can slow sales. Existing bookings stay at the agreed price."}
      </small>
      <MoneyControl
        label="Marketing budget"
        value={g.budgets[0]}
        min={g.spent[0]}
        max={250000}
        step={10000}
        onChange={(amount) => {
          const budgets = [...g.budgets];
          budgets[0] = amount;
          edit({ budgets });
        }}
      />
      {types[g.type].public && (
        <MoneyControl
          label="Ticket price"
          value={g.ticket}
          min={0}
          max={100}
          step={1}
          onChange={(ticket) => edit({ ticket })}
        />
      )}
      <Contracts g={g} />
      <details className="moneyDetails">
        <summary>Full accounts &amp; budgets</summary>
        {full}
      </details>
    </div>
  );
}

function FullFinance({
  g,
  edit,
  fc,
  outlook,
}: Props & {
  fc: ReturnType<typeof forecast>;
  outlook: ReturnType<typeof cashOutlook>;
}) {
  const result = report(g);
  const venueRemaining = Math.max(0, hire(g) - g.paidHire);
  const due = remainingCosts(g);
  const wages = due.staff + due.directorSalary;
  const unspent = g.budgets.reduce(
    (sum, value, i) => sum + Math.max(0, value - g.spent[i]),
    0,
  );
  const projected = g.opening + fc.profit;
  return (
    <main style={{ maxWidth: 540, width: "100%", minWidth: 0 }}>
      <p>
        Spent <b>{money(g.cost)}</b> · Committed <b>{money(fc.committed)}</b>
      </p>
      <div className="row" style={{ flexWrap: "wrap", gap: 14 }}>
        <div>
          <small style={muted}>Cash available</small>
          <h3 style={{ margin: "2px 0" }}>{money(g.cash)}</h3>
        </div>
        <div>
          <small style={muted}>Forecast at close</small>
          <h3
            style={{
              margin: "2px 0",
              color: projected < 0 ? "#a9362b" : "#3045ba",
            }}
          >
            {money(projected)}
          </h3>
        </div>
      </div>
      {followUp(g).map((t) => (
        <div className="callDetail" key={t}>
          {t}
        </div>
      ))}
      <CostSheet g={g} />
      <CashPlan g={g} outlook={outlook} />
      <div style={panel}>
        <div className="split">
          <h3 style={{ margin: "0 0 4px" }}>Cash flow</h3>
          <span style={{ fontSize: 12 }}>
            {g.season} {g.year} · {g.planningWeeks} weeks
          </span>
        </div>
        <Cashflow g={g} end={projected} />
        <p style={muted}>
          The line shows recorded weekly cash, then an estimate through show
          close. The dotted marker is the current week; the dashed line is £0.
        </p>
      </div>
      <div style={panel}>
        <h3 style={{ margin: "0 0 6px" }}>Live forecast</h3>
        <p>
          Build, supply and admission costs at current bookings ·{" "}
          {money(result.production)}. These are settled after breakdown.
        </p>
        <p style={muted}>
          At current prices, the forecast uses{" "}
          {Math.round(result.sqm).toLocaleString("en-GB")} sqm already booked
          and {Math.round(g.regs).toLocaleString("en-GB")} registrations
          recorded so far. Future stand sales are estimated from the remaining
          weeks, sales team, reputation and show type.
        </p>
        <p style={muted}>
          Projected operating result: <b>{money(fc.profit)}</b>. It includes
          likely stand income, extras and visitor income, then subtracts
          remaining venue instalments, budgets, payroll, overheads and known
          charges. Stand conversion uses this show type, price, sales team and
          reputation. The season bonus depends on your final results.
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
            gap: 8,
            marginTop: 8,
          }}
        >
          <div>
            <small style={muted}>Venue still due</small>
            <div>{money(venueRemaining)}</div>
          </div>
          <div>
            <small style={muted}>Budgets unspent</small>
            <div>{money(unspent)}</div>
          </div>
          <div>
            <small style={muted}>Wages through close</small>
            <div>{money(wages)}</div>
          </div>
          <div>
            <small style={muted}>Capacity sold</small>
            <div>
              {Math.round(result.sqm).toLocaleString("en-GB")} /{" "}
              {Math.round(g.gross * 0.48).toLocaleString("en-GB")} sqm
            </div>
          </div>
        </div>
        <p style={muted}>
          Forecast assumes current staffing and no new event shocks. Actual cash
          is updated each week, and committed spend cannot be recovered.
        </p>
      </div>
      <div style={panel}>
        {!g.simple && <Contracts g={g} />}
        <Budgets g={g} edit={edit} />
      </div>
    </main>
  );
}

export function CostSheet({
  g,
  closed = false,
}: {
  g: Game;
  closed?: boolean;
}) {
  const now = runningCosts(g),
    due = remainingCosts(g),
    paid = g.paidCosts;
  const active = g.team.filter((s) => !s.wait).length + 1;
  const desks = deskCapacity(g);
  return (
    <section style={panel} className="costSheet">
      <div className="split">
        <h3>Running costs</h3>
        <b>{closed ? money(total(paid)) : money(total(now)) + "/wk"}</b>
      </div>
      {!closed && (
        <p style={muted}>
          {active} on the show team including you · {desks} desks
          {active > desks ? " + " + (active - desks) + " overflow" : ""} ·{" "}
          {money(total(due))} still due
        </p>
      )}
      <details open={!closed}>
        <summary>Paid this edition · {money(total(paid))}</summary>
        <table>
          <thead>
            <tr>
              <th>Show costs</th>
              {!closed && <th>Weekly</th>}
              <th>Paid</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((k) => (
              <tr key={k}>
                <td>{costLabels[k]}</td>
                {!closed && <td>{money(now[k])}</td>}
                <td>{money(paid[k])}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th>Total</th>
              {!closed && <th>{money(total(now))}</th>}
              <th>{money(total(paid))}</th>
            </tr>
          </tfoot>
        </table>
        <p style={muted}>
          Your director salary is {money(directorPay)}/year. The forecast
          includes new hires from their start date. Each overflow desk costs £95
          a week. Commission and sales travel come out of the Sales budget.
        </p>
      </details>
    </section>
  );
}

function CashPlan({
  g,
  outlook,
}: {
  g: Game;
  outlook: ReturnType<typeof cashOutlook>;
}) {
  const { low, lowWeek, next, bill, regular } = outlook;
  const offer = earlyOffer(g);
  return (
    <section style={panel}>
      <h3 style={{ margin: "0 0 8px" }}>Cash before opening</h3>
      <div className="split">
        <span>Lowest balance</span>
        <b style={{ color: low < 0 ? "#9c3316" : "#186451" }}>
          {money(low)} · {lowWeek ? "Week " + lowWeek : "Today"}
        </b>
      </div>
      {next > 0 && (
        <div className="split">
          <span>Venue payment</span>
          <b>
            {money(bill)} · Week {next}
          </b>
        </div>
      )}
      {regular > 0 && (
        <div className="split">
          <span>Invoices due in</span>
          <b>{money(regular)} · Week 12</b>
        </div>
      )}
      <p style={muted}>
        Assumes no new sales. Includes signed balances, café income, staff,
        office costs, department budgets and hall payments. Weeks count down to
        opening.
      </p>
      {offer && (
        <div className="earlyOffer">
          <b>Offer 2% off for early payment</b>
          <p>
            Collect {offer.rows.length} outstanding{" "}
            {offer.rows.length === 1 ? "balance" : "balances"} today. Give up{" "}
            {money(offer.discount)} in stand income. You can do this once per
            edition.
          </p>
          <button onClick={() => update(collectEarly)}>
            Collect {money(offer.receipt)} now
          </button>
        </div>
      )}
    </section>
  );
}
