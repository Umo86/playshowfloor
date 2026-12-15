import { can, starterVenues } from "./data/entitlements";
import React from "react";
import type { Game } from "./engine/game";
import { venues, disclaimer } from "./data/venues";
import { calendarWeeks, midpoint, seasonName } from "./engine/calendar";
import { months, dateInfo } from "./data/config";

type Props = { g: Game; edit: (patch: Partial<Game>) => void };

const ratingNames = [
  "Transport",
  "Hotels",
  "Prestige",
  "Loading",
  "Local audience",
];
const factor = (rating: number) => Math.round((1 + (rating - 3) * 0.075) * 100);
const money = (amount: number) =>
  `£${Math.round(amount).toLocaleString("en-GB")}`;

function VenueSketch({ index, chosen }: { index: number; chosen: boolean }) {
  const roofs = [
    <>
      <path d="M12 37 38 20l26 17v27H12Z" />
      <path d="M17 37h42M22 40v20m14-20v20m14-20v20" />
    </>,
    <>
      <path d="M9 38h58v25H9z" />
      <path d="m9 38 10-15h38l10 15M20 39v23m18-23v23m18-23v23" />
      <path d="M13 45h50" />
    </>,
    <>
      <path d="M9 49 38 15l29 34v14H9Z" />
      <path d="M14 49h48M23 48v15m15-29v29m15-29v29" />
    </>,
    <>
      <path d="M8 39h60v25H8z" />
      <path d="M8 39q15-25 30 0 15-25 30 0" />
      <path d="M17 45h42M18 49v14m20-14v14m20-14v14" />
    </>,
  ];
  return (
    <svg
      className="vp-sketch"
      viewBox="0 0 76 72"
      role="img"
      aria-label="Original venue illustration"
    >
      <path className="vp-ground" d="M4 65h68" />
      <g
        className={chosen ? "vp-building vp-building-selected" : "vp-building"}
      >
        {roofs[index % roofs.length]}
      </g>
      <path className="vp-door" d="M33 63V50h10v13" />
      <circle className="vp-sun" cx="62" cy="14" r="5" />
    </svg>
  );
}

export default function VenuePicker({ g, edit }: Props) {
  const selected =
    venues[Math.max(0, Math.min(venues.length - 1, g.venue ?? 0))];
  const maxStep = Math.floor(selected.size / 1_000) * 1_000;
  const gross = Math.min(selected.size, Math.max(2_000, g.gross || 5_000));
  const openDays = Math.min(4, Math.max(2, g.days || 2));
  const hiredDays = openDays + 4;
  const hire = selected.rate * gross * hiredDays;
  const ratingFactors = selected.ratings.map((v, i) =>
    Math.round(100 + (v - 3) * [2, 2, 5, 3, 2][i]),
  );
  const selectedDate = g.date ?? 0;
  const weeksByMonth = months.map((_, month) =>
    calendarWeeks(g.season).filter((w) => Math.floor((w * 12) / 52) === month),
  );

  const selectVenue = (index: number) => {
    const venue = venues[index];
    const nextGross = Math.min(
      Math.floor(venue.size / 1000) * 1000,
      Math.max(2_000, g.gross || 5_000),
    );
    edit({ venue: index, gross: nextGross });
  };

  return (
    <section className="venue-picker" aria-label="Venue and date selection">
      <style>{`
      .venue-picker{--vp-paper:#fffaf0;--vp-ink:#183c38;--vp-teal:#09675c;--vp-gold:#d99a38;color:var(--vp-ink);font:inherit;background:var(--vp-paper);border:1px solid #e6ddca;padding:14px;border-radius:15px;max-width:100%;box-sizing:border-box}
      .venue-picker *{box-sizing:border-box}.venue-picker h3,.venue-picker h4{margin:0;color:var(--vp-ink)}
      .vp-heading{font-size:16px;font-weight:800;letter-spacing:.01em}.vp-sub{font-size:11px;line-height:1.45;color:#58706a;margin:4px 0 10px}
      .vp-venues{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
      .vp-card{min-width:0;text-align:left;display:flex;align-items:center;gap:8px;padding:8px;background:#fffdf8;border:1px solid #e4dac6;border-radius:11px;color:var(--vp-ink);cursor:pointer;font:inherit;transition:border-color .15s,background .15s,transform .15s}
      .vp-card:hover:not(:disabled){border-color:var(--vp-teal);transform:translateY(-1px)}.vp-card[aria-pressed=true]{border:2px solid var(--vp-teal);padding:7px;background:#eef6ed}
      .vp-card:disabled{opacity:.48;cursor:not-allowed}.vp-sketch{width:58px;height:52px;flex:0 0 58px;background:#f5eddb;border-radius:8px}
      .vp-ground{stroke:#bcae91;stroke-width:2}.vp-building{fill:#d9c59e;stroke:#436860;stroke-width:2;stroke-linejoin:round}.vp-building-selected{fill:#a9cabc;stroke:#09675c}.vp-door{fill:#fffaf0;stroke:#436860;stroke-width:1.5}.vp-sun{fill:#edbd62}
      .vp-card-copy{min-width:0}.vp-name{font-size:12px;font-weight:800;line-height:1.2}.vp-city{font-size:10px;color:#58706a;margin-top:2px}.vp-meta{font-size:10px;margin-top:5px;white-space:nowrap}.vp-tag{font-size:9px;text-transform:uppercase;letter-spacing:.06em;color:#6e5732;background:#f6e7c5;padding:2px 5px;border-radius:99px;display:inline-block;margin-top:4px}
      .vp-lock{font-size:9px;color:#974d3d;margin-top:3px}
      .vp-config{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:10px;margin-top:11px}
      .vp-panel{background:#f7f0e2;border:1px solid #e8ddc8;border-radius:11px;padding:10px;min-width:0}.vp-panel h4{font-size:12px;margin-bottom:6px}
      .vp-size-line{display:flex;align-items:baseline;justify-content:space-between;font-size:11px;gap:6px}.vp-size-line strong{font-size:14px}.vp-size-help{font-size:9px;color:#61756e}
      .vp-range{width:100%;accent-color:var(--vp-teal);margin:7px 0 3px}.vp-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.vp-step{border:1px solid #d9ceb8;background:#fffdf7;color:var(--vp-ink);border-radius:6px;padding:4px 2px;font-size:9px;cursor:pointer}.vp-step[aria-pressed=true]{background:var(--vp-teal);border-color:var(--vp-teal);color:white}
      .vp-days{display:flex;gap:4px;margin-top:8px}.vp-days button{flex:1;border:1px solid #d9ceb8;background:#fffdf7;color:var(--vp-ink);padding:4px 0;border-radius:6px;font-size:10px;cursor:pointer}.vp-days button[aria-pressed=true]{background:var(--vp-teal);border-color:var(--vp-teal);color:#fff}
      .vp-hire{margin-top:7px;font-size:10px;line-height:1.45}.vp-hire strong{font-size:14px;color:var(--vp-teal)}.vp-terms{color:#61756e;font-size:9px}
      .vp-rating{display:grid;grid-template-columns:1fr auto;gap:4px 5px;font-size:9px;align-items:center}.vp-rating b{font-size:10px}.vp-stars{color:#aa7729;letter-spacing:1px}.vp-rating small{font-size:9px;color:#526d64}
      .vp-calendar{margin-top:11px}.vp-calendar-title{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:6px}.vp-calendar-title h4{font-size:12px}.vp-calendar-title span{font-size:10px;color:#61756e}
      .vp-months{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.vp-month{min-width:0;background:#f7f0e2;border:1px solid #e8ddc8;border-radius:8px;padding:5px}.vp-month-name{display:block;font-weight:800;font-size:9px;margin-bottom:4px}.vp-week-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(22px,1fr));gap:2px}.vp-week{border:1px solid transparent;background:#fffdf8;color:#45625b;border-radius:4px;padding:9px 0;font-size:11px;line-height:1;cursor:pointer;position:relative}.vp-week:hover{border-color:var(--vp-teal)}.vp-week[aria-pressed=true]{background:var(--vp-teal);color:white}.vp-week[data-kind=Peak]:not([aria-pressed=true]){background:#f2dfac;color:#684e1f}.vp-week[data-kind=Rival\\ expo]:not([aria-pressed=true]){background:#f2d8cb;color:#8b4a36}.vp-week[data-kind=Holiday]:not([aria-pressed=true]){background:#dbe8dc;color:#496850}
      .vp-legend{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:9px;color:#526d64}.vp-key{display:inline-flex;align-items:center;gap:3px}.vp-dot{width:7px;height:7px;border-radius:2px;background:#fffdf8;border:1px solid #d9ceb8}.vp-dot.peak{background:#f2dfac}.vp-dot.rival{background:#f2d8cb}.vp-dot.holiday{background:#dbe8dc}
      .vp-date-info{margin-top:7px;border-left:3px solid var(--vp-gold);padding:5px 7px;background:#fffdf7;border-radius:0 6px 6px 0;font-size:10px;line-height:1.4}.vp-disclaimer{border-top:1px solid #e5dac5;padding-top:7px;margin-top:9px;font-size:9px;line-height:1.35;color:#64756e}
      @media(max-width:390px){.venue-picker{padding:10px}.vp-card{padding:6px;gap:5px}.vp-card[aria-pressed=true]{padding:5px}.vp-sketch{width:42px;height:42px;flex-basis:42px}.vp-name{font-size:10px}.vp-meta{font-size:9px}.vp-config{grid-template-columns:1fr 1fr;gap:6px}.vp-panel{padding:7px}.vp-months{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.vp-week{font-size:8px;padding:4px 0}.vp-month{padding:4px}}
      @media(max-width:330px){.vp-venues{gap:5px}.vp-sketch{display:none}.vp-months{gap:3px}.vp-month-name{font-size:8px}}
    `}</style>

      <h3 className="vp-heading">Choose your venue</h3>
      <p className="vp-sub">Select your venue, space and dates.</p>
      <div className="vp-venues">
        {venues.map((venue, index) => {
          if (!can("otherVenues") && !starterVenues.includes(index))
            return null;
          const locked = venue.tier === "Major" && g.rep < 48;
          return (
            <button
              key={venue.name}
              className="vp-card"
              type="button"
              aria-pressed={g.venue === index}
              disabled={locked}
              onClick={() => selectVenue(index)}
            >
              <VenueSketch index={index} chosen={g.venue === index} />
              <span className="vp-card-copy">
                <span className="vp-name">{venue.name}</span>
                <span className="vp-city">{venue.city}</span>
                <span className="vp-meta">
                  {venue.size.toLocaleString("en-GB")} sqm · {venue.halls} halls
                </span>
                <br />
                <span className="vp-tag">{venue.tier}</span>
                {locked && <span className="vp-lock"> · unlock at 48 rep</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="vp-config">
        <div className="vp-panel">
          <h4>Space and hire</h4>
          <div className="vp-size-line">
            <span>Gross floor area</span>
            <strong>{gross.toLocaleString("en-GB")} sqm</strong>
          </div>
          <div className="vp-size-help">
            48% is saleable stand space; the rest is aisles, features, catering
            and fire lanes.
          </div>
          <input
            className="vp-range"
            aria-label="Gross venue area"
            type="range"
            min="2000"
            max={maxStep}
            step="1000"
            value={Math.min(gross, maxStep)}
            onChange={(e) => edit({ gross: Number(e.target.value) })}
          />
          <div className="vp-steps">
            {[2_000, Math.min(5_000, maxStep), maxStep]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map((value) => (
                <button
                  className="vp-step"
                  type="button"
                  key={value}
                  aria-pressed={gross === value}
                  onClick={() => edit({ gross: value })}
                >
                  {value.toLocaleString("en-GB")} sqm
                </button>
              ))}
          </div>
          <div className="vp-days" aria-label="Open days">
            {[2, 3, 4].map((day) => (
              <button
                type="button"
                key={day}
                aria-pressed={openDays === day}
                onClick={() => edit({ days: day })}
              >
                {day} open {day === 1 ? "day" : "days"}
              </button>
            ))}
          </div>
          <div className="vp-hire">
            Hire: <strong>{money(hire)}</strong>
            <br />
            <span className="vp-terms">
              {hiredDays} charged days: 3 build-up + {openDays} open + 1
              breakdown.
              <br />
              25% signing · 25% at week {midpoint(g)} · 50% at week 6.
              Cancellation forfeits payments made.
            </span>
          </div>
        </div>

        <div className="vp-panel">
          <h4>Venue factors</h4>
          <div className="vp-rating">
            {ratingNames.map((name, index) => (
              <React.Fragment key={name}>
                <span>{name}</span>
                <span>
                  <b>{selected.ratings[index]}/5</b>{" "}
                  <small>
                    ({ratingFactors[index] > 100 ? "+" : ""}
                    {ratingFactors[index] - 100}%)
                  </small>
                </span>
              </React.Fragment>
            ))}
          </div>
          <p className="vp-size-help" style={{ margin: "7px 0 0" }}>
            Factors adjust turnout, appeal and operations cost by up to ±15%.
          </p>
        </div>
      </div>

      <div className="vp-calendar">
        <div className="vp-calendar-title">
          <h4>Choose show week</h4>
          <span>{seasonName(g)}</span>
        </div>
        <div className="vp-months">
          {weeksByMonth.map(
            (weeks, month) =>
              !!weeks.length && (
                <div className="vp-month" key={months[month]}>
                  <span className="vp-month-name">{months[month]}</span>
                  <div className="vp-week-grid">
                    {weeks.map((week) => {
                      const kind = dateInfo(week);
                      return (
                        <button
                          key={week}
                          type="button"
                          className="vp-week"
                          data-kind={kind}
                          aria-pressed={selectedDate === week}
                          aria-label={`${months[month]} week ${week + 1}, ${kind}`}
                          title={`${months[month]} · week ${week + 1} · ${kind}`}
                          onClick={() => edit({ date: week })}
                        >
                          {week + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ),
          )}
        </div>
        <div className="vp-legend">
          <span className="vp-key">
            <i className="vp-dot" /> Clear
          </span>
          <span className="vp-key">
            <i className="vp-dot peak" /> Peak +8%
          </span>
          <span className="vp-key">
            <i className="vp-dot rival" /> Rival expo −18%
          </span>
          <span className="vp-key">
            <i className="vp-dot holiday" /> Holiday −12%
          </span>
        </div>
        <div className="vp-date-info">
          <strong>
            {months[Math.floor((selectedDate * 12) / 52)]} · week{" "}
            {selectedDate + 1}
          </strong>{" "}
          — {dateInfo(selectedDate)} week.
          {dateInfo(selectedDate) === "Rival expo"
            ? " A rival event reduces visitor turnout and stand sales."
            : dateInfo(selectedDate) === "Holiday"
              ? " A holiday period reduces turnout and sales."
              : dateInfo(selectedDate) === "Peak"
                ? " Peak event season boosts turnout."
                : " No calendar adjustment."}
        </div>
      </div>
      <div className="vp-disclaimer">{disclaimer}</div>
    </section>
  );
}
