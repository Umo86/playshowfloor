import React, { useEffect, useState } from "react";
import { retrieve } from "../platform";
import { onWebsite } from "../players";
import { type Academy, Published } from "./Certificate";
import type { Change } from "./Floor";
import * as S from "./simulation";
import * as Sales from "./sales";
import { refusal, decline } from "./decisions";
import { Portrait } from "./Portrait";

export const none: Academy = {
  active: false,
  owner: null,
  organisation: null,
  expires: null,
};
export const baseline = {
  pro: false,
  photo: false,
  checkout: false,
  proPence: 1499,
  academy: none,
};
export const membership = React.createContext(baseline);
export function ProLink({ text = "Explore Pro" }: { text?: string }) {
  return onWebsite ? (
    <a className="sfbtn" href="/#pro">
      {text} →
    </a>
  ) : (
    <small>Pro · website edition</small>
  );
}
export function Careers({
  slot,
  g,
  change,
  switchSlot,
}: {
  slot: number;
  g: S.Career;
  change: Change;
  switchSlot: (i: number) => void;
}) {
  const a = React.useContext(membership);
  const [slots, show] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void Promise.all(
      [31, 32, 33].map(async (s) => {
        try {
          const data =
            s === slot ? g : JSON.parse((await retrieve(s)) || "null");
          return data
            ? data.name +
                " · " +
                S.season(data) +
                " · " +
                (data.step === 6 ? S.phases[data.phase] : "Setup")
            : "New career";
        } catch {
          return "Unreadable save";
        }
      }),
    ).then((names) => {
      if (live) show(names);
    });
    return () => {
      live = false;
    };
  }, [slot, g]);
  return (
    <>
      <p>
        {a.academy.active
          ? a.academy.organisation + " · Academy"
          : a.pro
            ? "Show Floor Pro · lifetime"
            : "Show Floor Free"}{" "}
        · {a.photo ? "Studio unlocked" : "Manual avatar"}
      </p>
      <h3>Careers on this device</h3>
      <div className="saves">
        {slots.map((name, i) => (
          <button
            key={i}
            disabled={slot === 31 + i || (i > 0 && !a.pro)}
            onClick={() => switchSlot(31 + i)}
          >
            <b>{i + 1}</b>
            <span>{name}</span>
            <small>
              {slot === 31 + i ? "Playing" : i && !a.pro ? "Pro" : "Open →"}
            </small>
          </button>
        ))}
      </div>
      <h3>Boardroom</h3>
      <div className="sftools">
        {["Sunset Quay", "Midnight", "Golden hour"].map((name, i) => (
          <button
            key={name}
            aria-pressed={(a.pro ? g.theme : 0) === i}
            disabled={i > 0 && !a.pro}
            onClick={() => change((x) => (x.theme = i))}
          >
            {name}
            {i > 0 && !a.pro ? " · Pro" : ""}
          </button>
        ))}
      </div>
      <div className="productGrid">
        <section>
          <small>Free forever</small>
          <h3>Show Floor</h3>
          <p>
            Every season, four teams, floor planning and your CEO certificate.
          </p>
        </section>
        <section>
          <small>
            {a.pro ? "Active" : S.money((a.proPence || 1499) / 100) + " · once"}
          </small>
          <h3>Pro</h3>
          <p>
            £750,000 for new careers, time controls, sponsors, custom workers,
            international venues, reports and three slots.
          </p>
          {!a.pro && <ProLink />}
        </section>
        <section>
          <small>{a.photo ? "Active" : "£6.99 · once"}</small>
          <h3>Studio</h3>
          <p>
            Style your portrait using an upper-body photo. Available separately
            from Pro.
          </p>
          {onWebsite && !a.photo && (
            <a className="sfbtn" href="/#studio">
              Explore Studio →
            </a>
          )}
        </section>
        <section>
          <small>{a.academy.active ? "Active" : "From £499 / year"}</small>
          <h3>Academy</h3>
          <p>
            Train with your colleagues. Each seat includes Pro features for the
            licence term and optional result sharing.
          </p>
          {onWebsite && (
            <a className="sfbtn" href="/#academy">
              Academy →
            </a>
          )}
        </section>
      </div>
      <Published />
    </>
  );
}
export function Analytics({ g }: { g: S.Career }) {
  const a = React.useContext(membership);
  const t = S.totals(g),
    s = Sales.salesTotals(g);
  const paid = g.movements
    .filter((m) => m.key.startsWith("ads") || m.key.startsWith("retarget"))
    .reduce((x, m) => x - m.amount, 0);
  return (
    <details className="paymentLog">
      <summary>Commercial performance · Pro</summary>
      {a.pro ? (
        <>
          <div className="sfmetrics">
            <div>
              Close rate
              <b>
                {s.won + s.lost
                  ? Math.round((s.won / (s.won + s.lost)) * 100) + "%"
                  : "—"}
              </b>
            </div>
            <div>
              Margin per sale<b>{s.won ? S.money(s.margin / s.won) : "—"}</b>
            </div>
            <div>
              Campaign costs<b>{S.money(paid)}</b>
            </div>
            <div>
              Profit margin
              <b>
                {t.revenue
                  ? Math.round((t.profit / t.revenue) * 100) + "%"
                  : "—"}
              </b>
            </div>
          </div>
          {Object.entries(g.sales.losses).map(([why, n]) => (
            <div key={why} className="forecastLine">
              <span>{why}</span>
              <b>{n} lost</b>
            </div>
          ))}
          {g.sales.deals.length > 0 && (
            <h3>Sales contribution after fitting</h3>
          )}
          {Object.keys(s.wins).map((id) => (
            <div key={id} className="forecastLine">
              <span>
                {g.staff[+id].name} · {s.wins[+id]} sold
              </span>
              <b>
                {S.money(
                  g.sales.deals
                    .filter((d) => d.closer === +id)
                    .reduce((v, d) => v + d.margin, 0),
                )}
              </b>
            </div>
          ))}
          <h3>Daily forecast trend</h3>
          {!g.reports.length && <p>Available at the first close.</p>}
          {g.reports.map((r) => (
            <div key={r.label} className="forecastLine">
              <span>{r.label}</span>
              <b>{S.money(r.forecast)}</b>
            </div>
          ))}
        </>
      ) : (
        <>
          <p>
            Review conversion, margins, lost deals, staff contributions and
            daily forecast changes.
          </p>
          <ProLink />
        </>
      )}
    </details>
  );
}
export function Slowdown({ g, change }: { g: S.Career; change: Change }) {
  if (!Sales.campaignOpen(g)) return null;
  const id = Sales.pitchId(g),
    p = g.staff[id];
  return (
    <div className="checkIn quiet">
      <Portrait person={p} />
      <div>
        <small>{p?.name || "Julie Bennett"} · Slow market</small>
        <p>
          Organic enquiries are down 80% today.{" "}
          {p
            ? "Target past buyers for up to five leads. Sales still has to close them."
            : "Arrange Marketing cover to run a buyer campaign."}
        </p>
        {p && (
          <div className="sftools">
            <button
              disabled={S.totals(g).balance < 900}
              onClick={() => change((x) => Sales.retarget(x, true))}
            >
              Approve · £900
            </button>
            <button
              className="reject"
              onClick={() => change((x) => Sales.retarget(x, false))}
            >
              Reject · Morale −6 / team −2
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
export function Reject({ g, change }: { g: S.Career; change: Change }) {
  const r = refusal(g);
  if (!r) return null;
  const clone = structuredClone(g);
  if (!decline(clone)) return null;
  const t = S.totals(g),
    after = S.totals(clone);
  const delta = Math.round(after.forecast - t.forecast);
  const diff = after.balance - t.balance;
  const id =
    g.call === "person" ? g.peopleState.current?.worker : S.speaker(g)?.id;
  const cost = diff ? " · Cash " + S.money(diff) : "";
  return (
    <button
      className="answer reject"
      onClick={() =>
        change((x) => {
          if (x.call === g.call && x.caseCount === g.caseCount) decline(x);
        })
      }
    >
      <span>
        {r.label}
        {r.index >= 0 && <small>{S.questions(g)[g.call][3][r.index][0]}</small>}
      </span>
      <b className="impact" data-down="true">
        {id != null && g.staff[id]
          ? "Morale " +
            (clone.staff[id].levels[1] - g.staff[id].levels[1]) +
            " · "
          : ""}
        Team −2
        <small>
          {delta
            ? "Est. profit " + (delta > 0 ? "+" : "") + S.money(delta)
            : "No profit change"}
          {cost}
        </small>
      </b>
    </button>
  );
}
