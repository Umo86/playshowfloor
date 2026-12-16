import React, { useEffect, useRef, useState } from "react";
import { retrieve, persist, exportFile, native } from "../platform";
import { gamePlayer, request, onWebsite, type Recruit } from "../players";
import { Portrait, Profile } from "./Portrait";
import { ShowHall, Floor, type Change } from "./Floor";
import * as S from "./simulation";
import {
  type Career,
  type Person,
  departments,
  people,
  team,
  money,
  totals,
  season,
  phases,
} from "./simulation";
import { Pulse, Impact, CheckIn, Satisfaction, Support } from "./StaffMoment";
import { CloseNotice, Daily, LiveBudget, DayCard } from "./Daily";
import { Practice } from "./Practice";
import film from "./opening-day.mp4";
import { Activity, Indicator, Breakdown, Scorecard, Payables } from "./Trading";
import * as Ops from "./ops";
import * as P from "./peopleEvents";
import { Certificate } from "./Certificate";
import { refusal } from "./decisions";
import {
  Analytics,
  baseline,
  Careers,
  membership,
  none,
  ProLink,
  Reject,
  Slowdown,
} from "./Membership";
import "./style.css";
import "./commercial.css";
const stamp = (v: number) => String(v).padStart(2, "0");
const names = [
  "Appearance",
  "Sales",
  "Operations",
  "Marketing",
  "Content",
  "Meet Julie",
];
function Candidate({ p, g, pick }: { p: Person; g: Career; pick: () => void }) {
  const active = g.team.includes(p.id),
    person = people[p.id];
  return (
    <button className="candidate" onClick={pick} aria-pressed={active}>
      <Portrait person={p} />
      <span className="info3">
        <strong>{p.name}</strong>
        <small>
          {p.job || person.role} · {money(p.pay)}
        </small>
        <span>{p.specialties || person.tradeOff}</span>
        <b>
          {active ? "✓ On team" : p.notice ? "Unavailable" : "View profile →"}
        </b>
      </span>
    </button>
  );
}
function Recruitment({
  g,
  d,
  change,
  photo,
}: {
  g: Career;
  d: number;
  change: Change;
  photo: boolean;
}) {
  const { pro } = React.useContext(membership);
  const [focus, show] = useState(-1),
    [edit, design] = useState(false),
    [offer, setOffer] = useState(1),
    [all, setAll] = useState<Recruit[]>([]);
  const p = g.staff[focus],
    full = S.count(g, d) >= 3;
  useEffect(() => {
    if (onWebsite)
      void request<Recruit[]>("roster")
        .then(setAll)
        .catch(() => {});
  }, []);
  const choices = all.filter((c) => [0, 2, 1, 3][c.department] === d);
  return (
    <>
      <div className="split3">
        <h2>{departments[d]}</h2>
        <strong>{S.count(g, d)} / 3 hired</strong>
      </div>
      {g.feed[0]?.includes("turned down") && <p role="status">{g.feed[0]}</p>}
      <div className="candidateGrid">
        {g.staff
          .filter((p) => S.dept(p) === d)
          .map((p) => (
            <Candidate
              p={p}
              key={p.id}
              g={g}
              pick={() => {
                show(p.id);
                setOffer(1);
                design(false);
              }}
            />
          ))}
      </div>
      {p && (
        <div className="sfshade">
          <section className="sfsheet narrow" role="dialog">
            <div className="split3">
              <b>{p.job || people[p.id].role}</b>
              <button onClick={() => show(-1)}>Close</button>
            </div>
            <div className="cv">
              <Portrait person={p} />
              <div>
                <h2>{p.name}</h2>
                <p>{p.specialties || people[p.id].tradeOff}</p>
                {S.skills.map((t, i) => (
                  <div className="readout" key={t}>
                    {t}
                    <progress max="40" value={p.profile[i]} />
                    <b>{p.profile[i]}</b>
                  </div>
                ))}
              </div>
            </div>
            {g.step < 6 && (
              <button onClick={() => design(!edit)}>
                {edit ? "Done editing" : "Design character"}
              </button>
            )}
            {edit && (
              <>
                {pro ? (
                  <Profile
                    person={p}
                    photo={photo}
                    apply={(v) => change((a) => (a.staff[focus] = v))}
                  />
                ) : (
                  <ProLink text="Customise this worker with Pro" />
                )}
                {choices.length > 0 && (
                  <label>
                    Community characters
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const r = choices.find((x) => x.id === +e.target.value);
                        if (r)
                          change((a) => {
                            Object.assign(a.staff[focus], {
                              name: r.name,
                              job: r.title,
                              specialties: r.skills.join(", "),
                              community: r.hasFace ? r.id : 0,
                              custom: false,
                              face: "",
                            });
                          });
                      }}
                    >
                      <option value="">Choose a nomination</option>
                      {choices.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} · {c.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </>
            )}
            {g.team.includes(focus) ? (
              <button
                disabled={p.away > 0}
                onClick={() => {
                  change((a) => S.release(a, focus));
                  show(-1);
                }}
              >
                Remove from team
              </button>
            ) : (
              <>
                <label>
                  Salary offer
                  <select
                    value={offer}
                    onChange={(e) => setOffer(+e.target.value)}
                  >
                    {[0.95, 1, 1.05].map((x) => (
                      <option key={x} value={x}>
                        {money(Math.round(p.pay * x))} / year ·{" "}
                        {money((p.pay * x) / 52)} / week{" "}
                        {x === 0.95 ? " · may decline" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="sfprimary"
                  disabled={full || !!p.notice || !p.name.trim()}
                  onClick={() => {
                    change((a) => {
                      if (!S.hire(a, focus, offer)) return;
                      if (a.step === d + 1 && S.count(a, d) === 3) a.step++;
                    });
                    show(-1);
                  }}
                >
                  {full
                    ? "Department full"
                    : g.step < 6
                      ? "Hire now"
                      : "Hire · starts in 3 weeks"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
function Setup({
  g,
  change,
  photo,
  open,
}: {
  g: Career;
  change: Change;
  photo: boolean;
  open: () => void;
}) {
  const { pro } = React.useContext(membership);
  const step = g.step;
  const [practice, play] = useState(false);
  if (practice)
    return <Practice source={g} exit={() => play(false)} Film={Film} />;
  return (
    <section className="sfsetup">
      <div className="setupbar">
        <b>SHOW FLOOR</b>
        <span>
          {names.map((x, i) => (
            <strong
              key={x}
              className={i === step ? "current" : i < step ? "done" : ""}
            >
              {x}
            </strong>
          ))}
        </span>
        <button className="careersBtn" onClick={open}>
          Careers
        </button>
        <small>{step + 1} / 6</small>
      </div>
      <div className="sfwrap" key={step}>
        {step === 0 ? (
          <div className="setupSplit">
            <div className="identity3">
              <small>01 / Take your seat</small>
              <h1>You’re the CEO</h1>
              <Portrait person={g.ceo} />
              <h3>{g.ceo.name}</h3>
              <p>Unpaid · 100 leadership points</p>
            </div>
            <div className="sfcard">
              <h2>Your character</h2>
              <Profile
                person={g.ceo}
                apply={(v) => change((a) => (a.ceo = v))}
                photo={photo}
              />
            </div>
          </div>
        ) : step < 5 ? (
          <div className="sfcard">
            <small>
              Choose one to three · the third hire opens the next step
            </small>
            <Recruitment g={g} d={step - 1} photo={photo} change={change} />
          </div>
        ) : (
          <div className="setupSplit">
            <div className="identity3">
              <small>Your event director</small>
              <h1>Julie Bennett</h1>
              <Portrait />
              <p>
                “I’ll run the floor. You make the big calls. What are we putting
                on this {g.spring ? "Spring" : "Autumn"}?”
              </p>
              <p>
                {g.team.length} hires · {money(S.weeksalary(g))} weekly pay
                including Julie
              </p>
            </div>
            <div className="sfcard">
              <small>
                {season(g)} · {S.halls[g.hall]}
              </small>
              <h2>{g.name || "Your show"}</h2>
              <p>
                Sell stands and bring in visitors. Aim for 75% satisfaction from
                both your team and your exhibitors.
              </p>
              <button className="sfprimary" onClick={() => play(true)}>
                Try a quick show →
              </button>
              <p>8 decisions · about 2 minutes · practice only</p>
              <details>
                <summary>Customise the show</summary>
                <label>
                  Show name
                  <input
                    value={g.name}
                    maxLength={45}
                    onChange={(e) => change((a) => (a.name = e.target.value))}
                  />
                </label>
                <div className="attributes">
                  <label>
                    Format
                    <select
                      value={g.format}
                      onChange={(e) =>
                        change((a) => {
                          a.format = +e.target.value;
                          a.name = S.shows[a.format];
                        })
                      }
                    >
                      {S.shows.map((n, i) => (
                        <option key={n} value={i}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Venue
                    <select
                      value={g.hall}
                      onChange={(e) =>
                        change((a) => (a.hall = +e.target.value))
                      }
                    >
                      {S.halls.map((n, i) => (
                        <option
                          key={n}
                          value={i}
                          disabled={i >= S.freeHalls && !pro}
                        >
                          {n}
                          {i >= S.freeHalls && !pro ? " · Pro" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Opening date
                    <input
                      value={g.date}
                      type="date"
                      onChange={(e) => change((a) => (a.date = e.target.value))}
                    />
                  </label>
                  <label>
                    Show days
                    <select
                      value={g.days}
                      onChange={(e) =>
                        change((a) => (a.days = +e.target.value))
                      }
                    >
                      {[2, 3, 4].map((i) => (
                        <option key={i}>{i}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    £ per m²
                    <input
                      type="number"
                      value={g.rate || ""}
                      onChange={(e) =>
                        change(
                          (a) =>
                            (a.rate = Math.max(
                              0,
                              Math.min(5000, Math.floor(+e.target.value)),
                            )),
                        )
                      }
                    />
                  </label>
                  <label>
                    Planning
                    <select
                      value={g.planning}
                      onChange={(e) =>
                        change((a) => (a.planning = +e.target.value))
                      }
                    >
                      {[5, 182, 364].map((v, i) => (
                        <option key={v} value={v}>
                          {["5 days · quick start", "26 weeks", "52 weeks"][i]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Brand colour
                    <input
                      type="color"
                      value={g.brand}
                      onChange={(e) =>
                        change((a) => (a.brand = e.target.value))
                      }
                    />
                  </label>
                  <label>
                    Guest ticket · £
                    <input
                      type="number"
                      value={g.ticket}
                      onChange={(e) =>
                        change(
                          (a) =>
                            (a.ticket = Math.max(
                              0,
                              Math.min(100, Math.round(+e.target.value)),
                            )),
                        )
                      }
                    />
                  </label>
                </div>
                <p>
                  Event funds <b>{money(g.capital)}</b> · lease{" "}
                  {money(S.lease(g))} · deposit {money(S.lease(g) * 0.4)}
                </p>
              </details>
              <small>
                Career · 5 minutes per day · {(g.planning + g.days + 4) * 5}{" "}
                minutes to results at normal speed.{" "}
                {g.history.length
                  ? "Keep your returning exhibitors."
                  : "Eight confirmed stands and an opening sponsor slot included."}
              </small>
            </div>
          </div>
        )}
      </div>
      <footer>
        {step > 0 && !g.history.length && (
          <button onClick={() => change((a) => a.step--)}>Back</button>
        )}
        {step > 0 && step < 5 && (
          <>
            <span>{money(S.weeksalary(g))} / week incl. Julie</span>
            {!S.count(g, step - 1) && (
              <button
                className="sfprimary"
                onClick={() =>
                  change((a) => {
                    if (S.hire(a, (step - 1) * 6)) a.step++;
                  })
                }
              >
                Pick recommended →
              </button>
            )}
          </>
        )}
        {(step === 0 || step === 5 || S.count(g, step - 1) > 0) && (
          <button
            className="sfprimary"
            disabled={
              !g.ceo.name.trim() ||
              (step === 5 && (!g.name.trim() || !g.rate || !g.date))
            }
            onClick={() =>
              change((a) => {
                if (step === 5) {
                  S.launch(a);
                  a.paused = false;
                } else a.step++;
              })
            }
          >
            {step === 5 ? "Book venue" : names[step + 1]} →
          </button>
        )}
      </footer>
    </section>
  );
}
function Team({
  g,
  change,
  photo,
}: {
  g: Career;
  change: Change;
  photo: boolean;
}) {
  const [d, set] = useState(0),
    [focus, view] = useState(-1),
    [recruit, choose] = useState(false);
  let p = g.staff[focus];
  return (
    <>
      <div className="sftools">
        {departments.map((n, i) => (
          <button
            key={i}
            aria-pressed={d === i}
            onClick={() => {
              set(i);
              view(-1);
              choose(false);
            }}
          >
            {n} · {S.count(g, i)}/3
          </button>
        ))}
      </div>
      <button
        onClick={() => {
          choose(!recruit);
          view(-1);
        }}
      >
        {recruit ? "Back to team" : "Recruit or replace"}
      </button>
      {recruit ? (
        <Recruitment d={d} change={change} g={g} photo={photo} />
      ) : (
        <>
          <div className="candidateGrid">
            {team(g)
              .filter((a) => S.dept(a) === d)
              .map((a) => (
                <Candidate key={a.id} p={a} g={g} pick={() => view(a.id)} />
              ))}
          </div>
          {p && (
            <section className="attention">
              <h2>{p.name}</h2>
              <p>
                {p.away
                  ? p.reason +
                    " · " +
                    Math.ceil(p.away / 24) +
                    " days remaining"
                  : p.pending >= 0
                    ? S.care[p.pending][0] + " · due next working hour"
                    : "Ready · one action per working hour"}
              </p>
              {S.meters.map((x, i) => (
                <div className="readout" key={x}>
                  <span>{x}</span>
                  <progress max="100" value={p.levels[i]} />
                  <b>{p.levels[i]}</b>
                </div>
              ))}
              {p.away ? (
                <button
                  disabled={p.cover}
                  onClick={() => change((a) => S.cover(a, focus))}
                >
                  {p.cover
                    ? "Cover active · 85%"
                    : "Arrange cover · £180 per day"}
                </button>
              ) : (
                <div className="sftools">
                  {S.care.map(([title, fee, effect], i) => (
                    <button
                      disabled={
                        !S.canAct(g, p.id, i) ||
                        (i === 7 &&
                          (!!p.raised || (g.call === "pay" && g.who === p.id)))
                      }
                      key={title}
                      onClick={() => change((a) => S.action(a, p.id, i))}
                    >
                      {title}{" "}
                      {fee
                        ? money(
                            fee *
                              ([3, 4].includes(i)
                                ? team(g).filter((t) => !t.away).length
                                : 1),
                          )
                        : i === 7
                          ? money(p.pay * 1.05) + "/yr"
                          : ""}
                      <small>{effect}</small>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
      <h3>Office upgrades</h3>
      {S.upgrades.map(([title, v, effect], i) => (
        <button
          key={i}
          disabled={
            g.office.includes(i) || g.phase > 0 || totals(g).balance < v
          }
          onClick={() => change((a) => S.buy(a, i, false, true))}
        >
          {title} · {money(v)}
          <small>{effect}</small>
        </button>
      ))}
    </>
  );
}
function Suppliers({
  g,
  change,
  close,
}: {
  g: Career;
  change: Change;
  close: () => void;
}) {
  const [picks, pick] = useState(
    g.booked.length ? g.booked : [1, 1, 1, 1, 1, 1],
  );
  const total = picks.reduce((v, b, i) => v + Ops.opsPrice(g, i, b), 0);
  return (
    <>
      <p>
        Operations negotiates at 10:30 and asks about deposits at 14:00. Sign
        early to pay 30% now. The contractor requests the balance during build.
      </p>
      <Payables g={g} />
      {S.packages.map(([title, , ...companies], i) => (
        <div key={i} className="bids">
          <h3>{title}</h3>
          {companies.map((company, j) => (
            <button
              key={j}
              aria-pressed={picks[i] === j}
              disabled={
                !!g.booked.length || g.call === "ops" || g.call === "incident"
              }
              onClick={() => pick(picks.map((b, n) => (n === i ? j : b)))}
            >
              {company} · {money(Ops.opsPrice(g, i, j))}
              <small>{S.bids[j]}</small>
            </button>
          ))}
        </div>
      ))}
      <button
        className="sfprimary"
        disabled={
          !!g.booked.length || g.call === "ops" || g.call === "incident"
        }
        onClick={() => {
          change((a) => {
            if (!S.contract(a, picks)) {
              Ops.openOps(a);
              return;
            }
            if (a.call === "bids") {
              a.call = "";
              a.outcomes.push("bids");
            }
          });
          close();
        }}
      >
        {g.booked.length ? "Contracted" : "Sign contracts"} · {money(total)}
      </button>
    </>
  );
}
function Money({ g }: { g: Career }) {
  let t = totals(g);
  return (
    <>
      <div className="sfmetrics">
        <div>
          Cash<b>{money(t.balance)}</b>
        </div>
        <div>
          Revenue<b>{money(t.revenue)}</b>
        </div>
        <div>
          Costs<b>{money(t.costs)}</b>
        </div>
        <div>
          Forecast<b>{money(t.forecast)}</b>
        </div>
      </div>
      <Breakdown g={g} />
      <Analytics g={g} />
      <p>
        CEO £0 · Julie £68,000/year · All wages {money(S.weeksalary(g))}/week.
        The forecast includes remaining payroll, operating costs, unbooked
        service allowances, agency cover, estimated visitor income and likely
        future stand sales. Live offers are valued at full price. Discounting
        reduces forecast profit. A booking collects a 30% deposit.
      </p>
      <div className="accountLine">
        <b>Item</b>
        <b>Contract</b>
        <b>Cash movement</b>
      </div>
      {g.ledger
        .slice()
        .reverse()
        .map((r) => (
          <div key={r.key} className="accountLine">
            <span>{r.label}</span>
            <span>{money(r.value)}</span>
            <span>{money(r.paid)}</span>
          </div>
        ))}
    </>
  );
}
function Results({
  g,
  change,
  open,
}: {
  g: Career;
  change: Change;
  open: () => void;
}) {
  const { academy } = React.useContext(membership);
  const t = totals(g),
    firms = S.sold(g);
  return (
    <div className="sfwrap">
      <section className="sfcard">
        <small>
          {g.name} / {season(g)} / Final accounts
        </small>
        <h1>
          {money(Math.abs(t.profit))} {t.profit >= 0 ? "profit" : "loss"}
        </h1>
        <Satisfaction g={g} end />
        <div className="sfmetrics">
          <div>
            Revenue<b>{money(t.revenue)}</b>
          </div>
          <div>
            Costs<b>{money(t.costs)}</b>
          </div>
          <div>
            Visits<b>{g.visitors.toLocaleString()}</b>
          </div>
          <div>
            Rebookings
            <b>
              {firms.filter((s) => S.renewal(g, s)).length} / {firms.length}
            </b>
          </div>
        </div>
        <Certificate g={g} academy={academy} />
        <button onClick={open}>Careers &amp; public links</button>
        <Scorecard g={g} />
        {g.reports[0] && (
          <details>
            <summary>Final day report</summary>
            <DayCard r={g.reports[0]} />
          </details>
        )}
        <h2>From the floor</h2>
        {firms.slice(0, 3).map((s, i) => (
          <p key={i}>
            <b>
              {s.firm} · S{s.id}
            </b>
            <br />“
            {i === 0 && g.earned === 42000
              ? "Our biggest rival on the screen all day? Let’s discuss that before we renew."
              : i === 1 && g.heat
                ? "That buyer tour brought people over just when we needed them."
                : S.renewal(g, s)
                  ? "We want our spot back next time. We’ve started planning the stand."
                  : "The footfall didn’t justify our spend. Can we talk about a new spot?"}
            ”
          </p>
        ))}
        {!firms.length && (
          <p>
            Julie · No exhibitors booked. Lower your rate and hire a strong
            closer before relaunching.
          </p>
        )}
        <details>
          <summary>Full accounts</summary>
          <Money g={g} />
        </details>
        <h3>Career</h3>
        {g.history.map((r) => (
          <p key={r.season}>
            {r.season} · {money(r.profit)} · {r.sold} exhibitors · {r.visits}{" "}
            visitors
          </p>
        ))}
        {!g.spring && (
          <b>
            Year profit{" "}
            {money(g.history.slice(-2).reduce((n, x) => n + x.profit, 0))}
          </b>
        )}
        <div className="sftools">
          <button
            className="sfprimary"
            onClick={() => change((a) => S.nextSeason(a, true))}
          >
            Start {g.spring ? "Autumn" : "Spring"} with renewals →
          </button>
          <button onClick={() => change((a) => S.nextSeason(a, false))}>
            Reopen every stand
          </button>
        </div>
      </section>
    </div>
  );
}
const tabs = ["Team", "Activity", "More"];
const defaultAccess = baseline;
function Film({ done }: { done: () => void }) {
  const [tap, set] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    player.current?.play().catch(() => set(true));
  }, []);
  return (
    <div className="sfmovie">
      <video
        ref={player}
        src={film}
        controls
        playsInline
        onEnded={done}
        onPlay={() => set(false)}
        onError={() => set(true)}
      />
      <div className="sftools">
        {tap && (
          <button
            className="sfprimary"
            onClick={() => player.current?.play().catch(done)}
          >
            Play opening film
          </button>
        )}
        <button onClick={done}>Skip film →</button>
      </div>
    </div>
  );
}
export function Sunset({ legacy }: { legacy: () => void }) {
  const [g, setGame] = useState<Career>(),
    [access, grant] = useState(defaultAccess),
    [page, tab] = useState(
      new URLSearchParams(location.search).has("careers") ? "Careers" : "",
    ),
    [error, notify] = useState(""),
    [old, found] = useState(false),
    [speed, rate] = useState(1),
    [preview, replay] = useState(false),
    [celebrate, announce] = useState(false),
    [loadError, corrupt] = useState(false);
  const ref = useRef<Career | undefined>(undefined),
    [slot, selectSlot] = useState(31);
  const save = (a: Career) =>
    void persist(slot, JSON.stringify(a)).catch(() =>
      notify("Couldn’t autosave. Export your career from Settings."),
    );
  const change: Change = (fn) => {
    if (!ref.current) return;
    let a = structuredClone(ref.current);
    fn(a);
    S.stampChanges(a, "CEO decision");
    ref.current = a;
    setGame(a);
    save(a);
  };
  function reset(pro = access.pro) {
    let a = S.freshCareer(pro, crypto.getRandomValues(new Uint32Array(1))[0]);
    ref.current = a;
    setGame(a);
    tab("");
    corrupt(false);
  }
  useEffect(() => {
    void (async () => {
      let rights = onWebsite
        ? await request<typeof defaultAccess>("access").catch(
            () => defaultAccess,
          )
        : defaultAccess;
      const academy = onWebsite
        ? await request<typeof none>("academy/access").catch(() => none)
        : none;
      rights = {
        ...baseline,
        ...rights,
        academy,
        pro: !!rights.pro || academy.active,
      };
      grant(rights);
      const selected = Number(new URLSearchParams(location.search).get("slot"));
      const slot = rights.pro && [32, 33].includes(selected) ? selected : 31;
      selectSlot(slot);
      try {
        found(!!(await retrieve(0)));
        let data = await retrieve(slot);
        if (data) {
          const a = S.parseCareer(data);
          if (a.staff.some((p) => p.community)) {
            const roster = onWebsite
              ? await request<Recruit[]>("roster").catch(() => [])
              : [];
            for (const p of a.staff)
              if (
                p.community &&
                !roster.some((r) => r.id === p.community && r.hasFace)
              )
                p.community = 0;
          }
          if (a.step < 6) a.paused = false;
          ref.current = a;
          setGame(a);
        } else {
          reset(rights.pro);
          if (new URLSearchParams(location.search).has("careers"))
            tab("Careers");
        }
      } catch {
        corrupt(true);
      }
    })();
  }, []);
  const active =
    g &&
    g.step === 6 &&
    !g.paused &&
    !g.call &&
    g.phase < 4 &&
    (!page ||
      ["Money", "Activity", "Daily report"].includes(page) ||
      (page === "Floor plan" && !g.phase)) &&
    !celebrate &&
    !preview;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.hidden || !ref.current || ref.current.call) return;
      let a = { ...ref.current },
        delta = access.pro ? speed : 1;
      if (
        Math.floor((a.seconds + delta * 4) / 37.5) !==
        Math.floor(a.seconds / 37.5)
      )
        a = structuredClone(a);
      S.advance(a, delta, access.pro);
      if (a.call || a.phase !== ref.current.phase) tab("");
      const changed = a.storyID !== ref.current.storyID;
      ref.current = a;
      setGame(a);
      if (changed || a.seconds % 10 === 0 || a.call || a.seconds < delta * 4)
        save(a);
    }, 1000);
    const flush = () => {
      if (ref.current) save(ref.current);
    };
    window.addEventListener("pagehide", flush);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", flush);
    };
  }, [active, speed, access.pro]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        tab("");
        replay(false);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (celebrate) {
      let timer = setTimeout(() => announce(false), 10000);
      return () => clearTimeout(timer);
    }
  }, [celebrate]);
  if (loadError)
    return (
      <div className="sf">
        <div className="sfcard">
          Couldn’t read this career.{" "}
          <button
            onClick={async () =>
              exportFile("Backup", (await retrieve(slot)) || "", "json")
            }
          >
            Download backup
          </button>
          <button onClick={() => reset()}>Start new</button>
        </div>
      </div>
    );
  if (!g) return <div className="sf">Opening Sunset Quay…</div>;
  if (page === "Practice")
    return (
      <div className="sf">
        <Practice source={g} exit={() => tab("")} Film={Film} />
      </div>
    );
  const t = totals(g),
    close = () => tab(""),
    pro = access.pro,
    photo = access.photo,
    plans = g.plan.filter((s) => s.kind < 3),
    call = g.call === "film" ? null : S.questions(g)[g.call],
    speaker = call ? S.speaker(g) : undefined;
  const working = active && speed > 0,
    stand = g.plan.find((s) => s.id === g.standView);
  const advance = (hours: number) => {
    if (pro) change((a) => S.advance(a, 0, pro, hours));
  };
  const complete = () => {
    if (preview) replay(false);
    else change(S.showtime);
  };
  const second = g.call === "person" ? g.staff[P.otherId(g)] : undefined;
  const tools = (
    <div className="sftools">
      <button
        disabled={!!g.call}
        onClick={() => change((a) => (a.paused = !a.paused))}
      >
        {working ? "Pause" : "Play"}
      </button>
      {pro && (
        <>
          <button
            disabled={!!g.call}
            onClick={() => {
              rate(speed === 1 ? 60 : 1);
              change((a) => (a.paused = false));
            }}
          >
            {speed === 1 ? "60×" : "1×"}
          </button>
          <button disabled={!!g.call} onClick={() => advance(1)}>
            +1 hour
          </button>
          <button disabled={!!g.call} onClick={() => advance(24)}>
            +1 day
          </button>
          <button disabled={!!g.call} onClick={() => advance(168)}>
            +1 week
          </button>
          <button disabled={!!g.call} onClick={() => advance(9000)}>
            Next decision
          </button>
        </>
      )}
    </div>
  );
  return (
    <membership.Provider value={access}>
      <div
        data-theme={pro ? g.theme : 0}
        className={"sf" + (g.phase > 0 ? " onSite" : "")}
      >
        {g.step < 6 ? (
          <>
            <Setup
              g={g}
              change={change}
              photo={photo}
              open={() => tab("Careers")}
            />
            {old && g.step === 0 && (
              <button className="legacy" onClick={legacy}>
                Previous career
              </button>
            )}
          </>
        ) : g.phase === 4 ? (
          <Results g={g} change={change} open={() => tab("Careers")} />
        ) : (
          <>
            <CloseNotice g={g} />
            <header className="sfbar">
              <button className="sflogo" onClick={() => tab("Settings")}>
                SHOW FLOOR
              </button>
              <div>
                <small>
                  {season(g)} · {pro ? "Pro" : "Free"}
                </small>
                <b>{g.name}</b>
              </div>
              <div>
                <small>
                  {phases[g.phase]} · Day {g.day}
                </small>
                <b>
                  {stamp(g.hour)}:{stamp(Math.floor(g.seconds / 2.5))}{" "}
                  {g.call ? "· Decide" : !working ? "· Paused" : "· Live"}
                </b>
              </div>
              <Satisfaction g={g} />
              <Indicator g={g} open={() => tab("Money")} />
              <button onClick={() => tab("Settings")}>
                <small>CEO</small>
                {g.ceo.name}
              </button>
            </header>
            <div className="sfscene">
              {g.phase > 0 && <ShowHall g={g} />}
              <div className="liveRow">
                <div className="sfcontext">
                  <small>
                    {S.halls[g.hall]} · {g.date}
                  </small>
                  <strong>
                    {t.balance < S.daily(g) + (g.phase ? 0 : g.adBudget)
                      ? "Low cash · review payments"
                      : g.phase
                        ? phases[g.phase]
                        : t.forecast < 0
                          ? "Loss risk · review stand rates"
                          : "Goal · profit and 75% satisfaction"}
                  </strong>
                  <span>
                    {S.sold(g).length} / {plans.length} stands ·{" "}
                    {g.visitors
                      ? g.visitors + " checked in"
                      : g.registrations + " registered"}
                  </span>
                </div>
                {!call && g.call !== "film" && (
                  <LiveBudget g={g} open={() => tab("Daily report")} />
                )}
              </div>
              {g.call === "film" || preview ? (
                <Film done={complete} />
              ) : celebrate ? (
                <div className="sfstart">
                  <small>
                    {S.halls[g.hall]} / {g.name}
                  </small>
                  <h1>Your event has started</h1>
                  <p>
                    {S.sold(g).length} exhibitors · {g.registrations} registered
                  </p>
                  <button onClick={() => announce(false)}>
                    Take control →
                  </button>
                </div>
              ) : call ? (
                <section className="meeting" key={g.call}>
                  <div className="speaker">
                    <Portrait person={speaker} />
                    <h3>{speaker?.name || "Julie Bennett"}</h3>
                    <small>
                      {speaker
                        ? speaker.job || people[speaker.id].role
                        : "Event Director"}
                    </small>
                  </div>
                  <div className="question">
                    {second && (
                      <div className="otherVoice">
                        <Portrait person={second} />
                        <b>Also at the table · {second.name}</b>
                      </div>
                    )}
                    <small>CEO decision · {g.caseCount + 1}</small>
                    <Pulse p={speaker} />
                    <h2>{call[1]}</h2>
                    <p>{call[2]}</p>
                    {g.call !== "incident" && call[0] === 0 && stand && (
                      <button
                        className="sflink"
                        onClick={() => tab("Floor plan")}
                      >
                        Locate S{stand.id} · {stand.w * stand.h} m² →
                      </button>
                    )}
                    {call[3].map(([title], n) =>
                      refusal(g)?.index === n ? null : (
                        <button
                          className="answer"
                          key={title}
                          onClick={() => {
                            change((a) => {
                              if (g.caseCount === a.caseCount)
                                S.resolve(a, g.call, n);
                            });
                            if (g.call === "sponsor") announce(true);
                          }}
                        >
                          <span>{title}</span>
                          <Impact g={g} n={n} />
                        </button>
                      ),
                    )}
                    <Reject g={g} change={change} />
                    {g.call === "bids" && (
                      <button
                        className="sflink"
                        onClick={() => tab("Suppliers")}
                      >
                        Compare all suppliers →
                      </button>
                    )}
                  </div>
                </section>
              ) : (
                <div className="atTable">
                  <div className="deskHead">
                    <small>At your desk</small>
                    <button className="sflink" onClick={() => tab("Activity")}>
                      All activity →
                    </button>
                  </div>
                  <Activity g={g} short />
                  <Slowdown g={g} change={change} />
                  <CheckIn g={g} change={change} />
                  <div className="sftools">
                    <button
                      className="sfprimary"
                      onClick={() => {
                        change((a) => S.nextTopic(a));
                        if (!ref.current?.call)
                          tab(g.phase ? "Activity" : "Team");
                      }}
                    >
                      {S.topic(g)
                        ? "Hear from the team →"
                        : g.phase
                          ? "Review activity"
                          : "Check on staff"}
                    </button>
                    <Support g={g} change={change} />
                  </div>
                </div>
              )}
            </div>
            <footer className="sfnav">
              <nav>
                {(g.call === "incident"
                  ? ["Money", "Activity", "Suppliers"]
                  : tabs
                ).map((x) => (
                  <button key={x} onClick={() => tab(x)}>
                    {x}
                  </button>
                ))}
              </nav>
              {tools}
            </footer>
          </>
        )}
        {page && (
          <div className="sfshade">
            <section className="sfsheet" role="dialog" aria-label={page}>
              <div className="split3">
                <h2>{page}</h2>
                <button onClick={close}>Close</button>
              </div>
              {page === "Careers" ? (
                <Careers
                  slot={slot}
                  g={g}
                  change={change}
                  switchSlot={async (i) => {
                    if (!pro || i === slot) return;
                    try {
                      await persist(slot, JSON.stringify(g));
                      location.assign(location.pathname + "?slot=" + i);
                    } catch {
                      notify("Save failed. Could not switch careers.");
                    }
                  }}
                />
              ) : page === "Daily report" ? (
                <Daily g={g} change={change} />
              ) : page === "More" ? (
                <div className="sftools">
                  <button className="sfprimary" onClick={() => tab("Practice")}>
                    Try a quick show →
                  </button>
                  {[
                    "Floor plan",
                    "Daily report",
                    "Suppliers",
                    "Programme",
                    "Money",
                    "Activity",
                    "Careers",
                    "Settings",
                  ].map((s) => (
                    <button key={s} onClick={() => tab(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              ) : page === "Team" ? (
                <Team g={g} change={change} photo={photo} />
              ) : page === "Floor plan" ? (
                <Floor g={g} change={change} close={close} />
              ) : page === "Suppliers" ? (
                <Suppliers g={g} change={change} close={close} />
              ) : page === "Money" ? (
                <Money g={g} />
              ) : page === "Programme" ? (
                <>
                  <p>
                    Marketing proposes the audience. Content runs the programme.
                    Each booking changes registrations, quality or income.
                  </p>
                  {S.activities.map(([title, cost, fee, reg, points], i) => (
                    <div className="split3" key={i}>
                      <div>
                        <b>{title}</b>
                        <small>
                          {money(cost)} cost ·{" "}
                          {fee
                            ? money(fee) +
                              " revenue · " +
                              money(fee * 0.3) +
                              " now, balance at close"
                            : reg + " potential registrations"}{" "}
                          · {points > 0 ? "+" : ""}
                          {points} quality
                        </small>
                      </div>
                      <button
                        disabled={
                          g.programme.includes(i) ||
                          (i >= 5 && !pro) ||
                          !!g.phase ||
                          cost > t.balance
                        }
                        onClick={() => change((a) => S.buy(a, i, pro))}
                      >
                        {g.programme.includes(i)
                          ? "Booked"
                          : i >= 5 && !pro
                            ? "Pro"
                            : g.phase
                              ? "Closed"
                              : "Book"}
                      </button>
                    </div>
                  ))}
                </>
              ) : page === "Activity" ? (
                <Activity g={g} />
              ) : (
                <>
                  <h3>{g.ceo.name} · CEO · £0 salary</h3>
                  <button onClick={() => tab("Careers")}>
                    Careers &amp; upgrades
                  </button>
                  <p>
                    Five active minutes per working day. Sales continues while
                    you edit the floor plan or read reports. Decisions and team
                    management pause the clock. The game saves on this device.
                  </p>
                  <div className="sftools">
                    <button
                      onClick={() => {
                        close();
                        replay(true);
                      }}
                    >
                      Watch Wave Expo film
                    </button>
                    {onWebsite && (
                      <a className="sfbtn" href="/#account">
                        Player account
                      </a>
                    )}
                    <button
                      onClick={() =>
                        exportFile(g.name, JSON.stringify(g), "json")
                      }
                    >
                      Export career
                    </button>
                    <button
                      onClick={() => {
                        if (
                          confirm(
                            "Replace this career? Export a copy first if you want to keep it.",
                          )
                        ) {
                          void persist(slot, "");
                          reset();
                        }
                      }}
                    >
                      New career
                    </button>
                    {old && <button onClick={legacy}>Previous career</button>}
                  </div>
                  <label>
                    Import backup
                    <input
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        let file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          if (file.size > 12000000) throw Error();
                          let a = S.parseCareer(await file.text());
                          if (
                            confirm(
                              "Replace the current career with " + a.name + "?",
                            )
                          ) {
                            a.paused = true;
                            ref.current = a;
                            setGame(a);
                            save(a);
                            close();
                          }
                        } catch {
                          notify("Unable to validate this save.");
                        }
                      }}
                    />
                  </label>
                  <div style={{ maxWidth: 230 }}>
                    <Portrait person={g.ceo} />
                  </div>
                  <Profile
                    person={g.ceo}
                    photo={photo}
                    points={false}
                    apply={(v) => change((a) => (a.ceo = v))}
                  />
                </>
              )}
            </section>
          </div>
        )}
        {error && (
          <button className="sfError" onClick={() => notify("")}>
            {error} ×
          </button>
        )}
      </div>
    </membership.Provider>
  );
}
