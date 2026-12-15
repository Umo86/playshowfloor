import React, { useMemo, useState } from "react";
import { ArrowRight } from "./Icons";
import { gb } from "./Setup";
import { SeasonArt } from "./SeasonArt";
import { dateInfo, dateFactor } from "./data/config";
import { starterVenues } from "./data/entitlements";
import { venues } from "./data/venues";
import { startNext, record, renewals } from "./engine/progression";
import {
  challenge,
  seasonName,
  calendarWeeks,
  calendarDate,
  following,
  totals,
  type SeasonRecord,
} from "./engine/calendar";
import { report, type Game } from "./engine/game";
import { panel, restore } from "./store";
import "./career.css";

const num = (v: number) => Math.round(v).toLocaleString("en-GB");
const cash = (v: number) => (v < 0 ? "−" : "") + gb(Math.abs(v));
function outcome(v: number) {
  return <b className={v < 0 ? "downNet" : "upNet"}>{cash(v)}</b>;
}
function ticket(g: Game) {
  const r = report(g);
  return challenge(g, r.visitors, r.sqm);
}
export function Goal({ g }: { g: Game }) {
  const t = ticket(g);
  return (
    <button
      className="goals seasonGoal"
      onClick={() => panel("Career")}
      aria-label="Career"
    >
      <small>
        {seasonName(g)} <ArrowRight size={14} />
      </small>
      <b>{t.label}</b>
      <progress
        value={Math.min(t.value, t.target)}
        max={t.target}
        aria-label="Season goal"
      />
      <small>
        {t.met ? "On target" : "Bonus"} · {gb(t.reward)}
      </small>
    </button>
  );
}
function Standings({
  rows,
  annual = false,
}: {
  rows: SeasonRecord[];
  annual?: boolean;
}) {
  const total = totals(rows);
  return (
    <table className="seasonScores">
      <thead>
        <tr>
          <th>Edition</th>
          <th>Stands</th>
          <th>Visitors</th>
          <th>Profit / loss</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.edition}>
            <th>
              <i data-leaf={r.season} />
              {annual ? r.season : seasonName(r)}
              {!r.finished && <small>Cancelled</small>}
            </th>
            <td>{num(r.stands)}</td>
            <td>{num(r.visitors)}</td>
            <td>{outcome(r.net)}</td>
          </tr>
        ))}
      </tbody>
      {annual && (
        <tfoot>
          <tr>
            <th>Full year</th>
            <td>{num(total.stands)}</td>
            <td>{num(total.visitors)}</td>
            <td>{outcome(total.net)}</td>
          </tr>
        </tfoot>
      )}
    </table>
  );
}
export function Career({ g }: { g: Game }) {
  const t = ticket(g),
    total = totals(g.career),
    next = following(g);
  const [year, setYear] = useState(g.career.at(-1)?.year);
  const years = Array.from(new Set(g.career.map((e) => e.year))).reverse();
  const rows = g.career.filter((s) => s.year === year);
  return (
    <div className="careerPanel">
      <div className="seasonMini" data-season={g.season}>
        <SeasonArt season={g.season} />
        <div className="ticketLabel">
          Edition {String(g.edition).padStart(2, "0")}
        </div>
        <h2>{seasonName(g)}</h2>
        <div>
          {calendarDate(g.date)} · {venues[g.venue].city}
        </div>
      </div>
      <div className="seasonChallenge">
        <strong>Season target · {gb(t.reward)}</strong>
        <p>
          {g.season === "Spring"
            ? "Bring in " + num(t.target) + " visitors."
            : "Sell " + t.target + "% of the available stand space."}{" "}
          Sign at least one exhibitor to earn the bonus at close.
        </p>
        <progress
          value={Math.min(t.value, t.target)}
          max={t.target}
          aria-label="Season target"
        />
        <small>
          {g.season === "Spring"
            ? num(t.value) + " visitors estimated from registrations"
            : t.value + "% sold"}{" "}
          · {num(g.returning)} renewals
        </small>
      </div>
      <p>
        Next up is <b>{seasonName(next)}</b>. Each new edition has 26 planning
        weeks. Autumn closes the year with both shows’ results.
      </p>
      <div className="careerMetrics">
        <div>
          <small>Shows held</small>
          <strong>{total.finished}</strong>
        </div>
        <div>
          <small>Visitors</small>
          <strong>{num(total.visitors)}</strong>
        </div>
        <div>
          <small>Career result</small>
          {outcome(total.net)}
        </div>
      </div>
      {year !== undefined && (
        <>
          <div className="split">
            <h3>Show history</h3>
            <select
              aria-label="Review year"
              value={year}
              onChange={(e) => setYear(+e.target.value)}
            >
              {years.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </div>
          <Standings rows={rows} annual={rows.length === 2} />
          {rows.map((s) => (
            <small key={s.edition}>
              {s.season} · {Math.round(s.rep)} reputation · {gb(s.bonus)} bonus
              {s.investment
                ? " · " + gb(s.investment) + " recovery capital"
                : ""}
            </small>
          ))}
        </>
      )}
      {g.awards.length > 0 && (
        <details>
          <summary>Milestones · {g.awards.length}</summary>
          <p>{g.awards.join(" · ")}</p>
        </details>
      )}
    </div>
  );
}
export function SeasonReview({ g, grade }: { g: Game; grade: string }) {
  const current = record(g),
    annual = g.season === "Autumn";
  const rows = [...g.career.filter((s) => s.year === g.year), current];
  const next = following(g),
    count = renewals(g);
  const [release, setRelease] = useState(false);
  const [date, setDate] = useState(next.date);
  const [venue, setVenue] = useState(g.venue);
  const n = useMemo(
    () => startNext(g, release, date, venue),
    [g, release, date, venue],
  );
  const effect = Math.round((dateFactor(date) - 1) * 100);
  const goal = ticket(g);
  return (
    <>
      <div className="seasonBanner" data-season={g.season}>
        <SeasonArt season={g.season} />
        <div className="ticketLabel">
          Edition {String(g.edition).padStart(2, "0")} · {g.company}
        </div>
        <h1>{annual ? g.year + " in review" : seasonName(g)}</h1>
        <div className="seasonByline">
          {g.logo && <img src={g.logo} alt="" />}
          <span>
            {g.name} · {venues[g.venue].city}
          </span>
        </div>
      </div>
      <div className="seasonWrap">
        <div className="seasonReport">
          <div className="split">
            <h2>
              {annual
                ? "Year-end results"
                : current.finished
                  ? "Show complete."
                  : "Show cancelled"}
            </h2>
            <span className="seasonGrade">
              {current.finished
                ? g.season + " · Grade " + grade
                : g.season + " · Closed early"}
            </span>
          </div>
          <Standings rows={rows} annual={annual} />
          {current.finished ? (
            <div className="seasonReward">
              {g.seasonBonus ? (
                <>
                  <b>+{gb(g.seasonBonus)} earned</b> · {goal.label} target met
                </>
              ) : (
                <>Season target · {goal.label} · No bonus</>
              )}
            </div>
          ) : (
            <div className="seasonReward">
              {g.red >= 4
                ? "Four weeks below the credit limit closed the show."
                : "You cancelled this edition."}{" "}
              Exhibitors were refunded. Venue payments of {gb(g.paidHire)} were
              forfeited.
            </div>
          )}
          <div className="seasonBalance">
            <span>
              Closing cash <b>{cash(g.cash)}</b>
            </span>
            <span>
              Reputation <b>{Math.round(current.rep)}/100</b>
            </span>
          </div>
        </div>
        <div className="seasonBooking">
          <div className="ticketLabel">Next edition · 26 weeks to plan</div>
          <h2>{seasonName(next)}</h2>
          <label>
            Venue
            <select
              aria-label="Next venue"
              value={venue}
              onChange={(e) => setVenue(+e.target.value)}
            >
              {[...new Set([...starterVenues, g.venue])].map((i) => (
                <option key={i} value={i} disabled={venues[i].size < g.gross}>
                  {venues[i].city} ·{" "}
                  {venues[i].size < g.gross
                    ? "Too small"
                    : gb(venues[i].rate * g.gross * (4 + g.days)) + " hire"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Show week
            <select
              aria-label="Show week"
              value={date}
              onChange={(e) => setDate(+e.target.value)}
            >
              {calendarWeeks(next.season).map((w) => (
                <option key={w} value={w}>
                  {calendarDate(w)} · {dateInfo(w)}
                </option>
              ))}
            </select>
          </label>
          <small>
            {effect
              ? (effect > 0 ? "+" : "") + effect + "% turnout"
              : "Standard turnout"}{" "}
            · {n.team.length} staff · {num(n.gross)} m² hall
          </small>
          {count > 0 && (
            <div className="renewToggle">
              <button aria-pressed={!release} onClick={() => setRelease(false)}>
                Keep {count} {count === 1 ? "renewal" : "renewals"}
              </button>
              <button aria-pressed={release} onClick={() => setRelease(true)}>
                Reopen all
              </button>
            </div>
          )}
          <small>
            {n.returning
              ? "Renewals keep their stands and rates. "
              : n.customPlan
                ? "Your designed stands go back on sale. "
                : "Sales starts with an open floor. "}
            Your team and upgrades stay.
          </small>
          {n.investment > 0 && (
            <div className="partnerNote">
              Recovery partner adds {gb(n.investment)} in capital for up to 8
              reputation points. You’ll start at {Math.round(n.rep)}/100.
            </div>
          )}
          <details>
            <summary>
              Cash after booking <b>{cash(n.cash)}</b>
            </summary>
            <small>
              Venue deposit −{gb(n.paidHire)} · Exhibitor deposits +
              {gb(n.received)}
            </small>
          </details>
          <button className="startSeason" onClick={() => restore(n)}>
            Start {seasonName(next)} <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
