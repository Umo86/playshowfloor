import React from "react";
import {
  type Career,
  money,
  totals,
  daily,
  departments,
  dept,
} from "./simulation";
import { Portrait } from "./Portrait";
import { salesTotals } from "./sales";
import { opsSummary } from "./ops";

const signed = (v: number) => (v > 0 ? "+" : "") + money(v);
export function Indicator({ g, open }: { g: Career; open: () => void }) {
  const { balance, forecast } = totals(g);
  return (
    <>
      {(
        [
          [balance, "Event cash", "cash"],
          [
            forecast,
            forecast < 0 ? "Forecast loss" : "Forecast profit",
            "forecast",
          ],
        ] as const
      ).map(([value, label, k]) => {
        const recent = g.timeline.find((t) => t[k] !== 0);
        return (
          <button className="figure" key={k} onClick={open} title={recent?.msg}>
            <small>{label}</small>
            <b className={value < 0 ? "negative" : ""}>{money(value)}</b>
            {recent && (
              <span
                key={recent.id}
                className={recent[k] < 0 ? "negative" : "credit"}
              >
                {signed(recent[k])}
              </span>
            )}
          </button>
        );
      })}
    </>
  );
}
export function Activity({ g, short = false }: { g: Career; short?: boolean }) {
  if (!g.timeline.length) return <p>{g.feed[0]}</p>;
  return (
    <div className="ticker" aria-live={short ? "polite" : "off"}>
      {g.timeline.slice(0, short ? 3 : undefined).map((t) => {
        const p = g.staff[t.owner];
        const name = p?.name || "Julie Bennett";
        const msg = t.msg.replace(name + " · ", "").replace("Julie · ", "");
        return (
          <article key={t.id} className="update">
            <Portrait person={p} />
            <div>
              <div className="byline">
                <b>{name}</b> {p ? departments[dept(p)] : "Director"}{" "}
                <time>{t.time}</time>
              </div>
              <div>{msg}</div>
              {(!!t.cash || !!t.forecast) && (
                <div className="moves">
                  {!!t.cash && (
                    <span className={t.cash < 0 ? "negative" : "credit"}>
                      Cash {signed(t.cash)}
                    </span>
                  )}
                  {!!t.forecast && (
                    <span className={t.forecast < 0 ? "negative" : "credit"}>
                      Forecast {signed(t.forecast)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function Scorecard({ g }: { g: Career }) {
  const s = salesTotals(g),
    o = opsSummary(g);
  return (
    <div className="tradingSummary">
      <h3>Sales</h3>
      <p>
        {s.won} won · {s.lost} lost · {money(s.discounts)} in discounts ·{" "}
        {money(s.margin)} direct margin
      </p>
      {Object.keys(s.wins).length > 0 && (
        <p>
          {Object.entries(s.wins)
            .map(([id, n]) => g.staff[Number(id)]?.name + " × " + n)
            .join(" · ")}
        </p>
      )}
      {s.reason && <p>Most common loss · {s.reason}</p>}
      <h3>Operations</h3>
      <p>
        {money(o.savings)} negotiated savings · {money(o.extras)} extras ·{" "}
        {money(o.credits)} credits · {signed(o.scope)} change of scope
      </p>
      <p>
        {money(Math.abs(o.variance))} {o.variance > 0 ? "over" : "under"} budget
        · {money(o.remaining)} contingency left
      </p>
      {!!g.incidents.history.length && (
        <details className="paymentLog">
          <summary>Decisions & outcomes ({g.incidents.history.length})</summary>
          {g.incidents.history.map((h) => (
            <section key={h.key} className="bill">
              <small>
                Day {h.day} · {g.staff[h.worker]?.name || "Julie Bennett"}
              </small>
              <strong>{h.title}</strong>
              <p>{h.decision}</p>
              <p>{h.outcome}</p>
              <div className="moves">
                <span>Cash {signed(h.cash)}</span>
                <span>Forecast {signed(h.forecast)}</span>
              </div>
            </section>
          ))}
        </details>
      )}
    </div>
  );
}
export function Breakdown({ g }: { g: Career }) {
  const t = totals(g);
  const due = g.ledger.reduce((v, r) => v + Math.max(0, r.value - r.paid), 0);
  const owed = g.ledger.reduce((v, r) => v + Math.max(0, r.paid - r.value), 0);
  return (
    <>
      <div className="cashSummary">
        {money(due)} to collect · {money(owed)} still to pay
      </div>
      {g.phase < 4 && (
        <p>
          Next daily payroll and overheads · {money(daily(g))} at close.{" "}
          {owed > 0 &&
            "Check contractor payment dates during build. Remaining bills settle at close."}
        </p>
      )}
      {t.balance < owed && (
        <p className="negative">
          Cash is below unpaid commitments. Review ad spend before placing
          another order.
        </p>
      )}
      <h3>How the forecast adds up</h3>
      {(
        [
          ["Signed revenue less costs", t.profit],
          ["Expected stand margin", t.floor],
          ["Tickets & visitors", t.tickets],
          ["Payroll & overheads", -t.future],
          ["Cover", -t.agency],
          ["Marketing left", -t.advertising],
          ["Supplier allowance", -t.services],
          ["Forecast profit", t.forecast],
        ] as const
      ).map(([label, v]) => (
        <div className="forecastLine" key={label}>
          <span>{label}</span>
          <b>{money(v)}</b>
        </div>
      ))}
      <Scorecard g={g} />
      <Payables g={g} />
      <details className="paymentLog">
        <summary>Cash receipts & payments ({g.movements.length})</summary>
        {g.movements
          .slice()
          .reverse()
          .map((m, i) => (
            <div key={i} className="forecastLine">
              <span>
                D{m.day} · {m.reason}
              </span>
              <strong className={m.amount < 0 ? "negative" : "credit"}>
                {signed(m.amount)}
              </strong>
            </div>
          ))}
      </details>
    </>
  );
}

export function Payables({ g }: { g: Career }) {
  const extra = g.ledger.filter(
    (r) =>
      r.value !== r.paid &&
      !g.ops.orders.some((o) => o.invoice === r.key) &&
      /^(lease$|space|zone-staff-|deal|venue-|replacement-deal)/.test(r.key),
  );
  if (!g.ops.orders.length && !extra.length) return null;
  const delayed = g.ops.cases.find((c) => c.kind === "booking" && c.scheduled);
  const balance = g.ops.cases.find((c) => c.kind === "balance");
  const deferredToClose = g.ops.cases.some(
    (c) => c.kind === "deposit" && c.outcome,
  );
  return (
    <details className="paymentLog" open={g.phase < 4}>
      <summary>Supplier payment schedule</summary>
      {g.ops.orders.map((o) => {
        const row = g.ledger.find((r) => r.key === o.invoice);
        if (!row) return null;
        const due = Math.max(0, Math.round(100 * (row.paid - row.value)) / 100);
        const pending =
          delayed && due
            ? Math.max(
                0,
                Math.min(due, Math.round(o.price * 30) / 100 + row.paid),
              )
            : 0;
        const when =
          o.service !== 0 || deferredToClose
            ? "Final close"
            : balance?.scheduled
              ? "Opening day · 11:00"
              : balance?.outcome
                ? "Final close"
                : "Build day 3 · 13:00";
        return (
          <section key={o.invoice} className="bill">
            <div className="forecastLine">
              <strong>{o.supplier}</strong>
              <b className={due ? "" : "credit"}>
                {due ? money(due) + " due" : "Paid"}
              </b>
            </div>
            <small>
              Agreed {money(-row.value)} · Paid {money(Math.abs(row.paid))}
            </small>
            {!!pending && (
              <p>Deposit {money(pending)} · Build day 1 at 10:00</p>
            )}
            {due > pending && (
              <p>
                {when} · {money(due - pending)}
              </p>
            )}
          </section>
        );
      })}
      {!!g.incidents.duplicateDue && (
        <section className="bill">
          <strong>Security · £900 credit requested</strong>
          <p>
            Build day 3 at 09:00 · Operations cover and a signed delivery sheet
            required.
          </p>
        </section>
      )}
      {extra.map((r) => (
        <section className="bill" key={r.key}>
          <div className="forecastLine">
            <strong>{r.label}</strong>
            <b className={r.value > r.paid ? "credit" : ""}>
              {money(Math.abs(r.value - r.paid))}{" "}
              {r.value > r.paid ? "to collect" : "due"}
            </b>
          </div>
          <small>
            {r.key === "venue-catering" && g.incidents.catering
              ? "Estimate · payable at 13:00 on opening day"
              : "Final close"}
          </small>
        </section>
      ))}
    </details>
  );
}
