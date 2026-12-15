import React, { useLayoutEffect, useRef, useState } from "react";
import { roles } from "./data/config";
import { type Game, type Staff, staffName } from "./engine/game";
import { isLifeKind } from "./engine/life";
import { actionBlock, actions, doAction, hourly } from "./engine/wellbeing";
import { Portrait } from "./Portrait";
import { advanceHour, panel, ui, update, useGame } from "./store";
import "./crew.css";

const weeklyPay = (s: Staff) =>
  "£" + Math.round(s.pay / 52).toLocaleString("en-GB") + "/week";
const weeks = (n: number) => n + (n === 1 ? " week" : " weeks");

export const pendingPersonnel = (g: Game, s: Staff) =>
  g.business.target === s.id &&
  (isLifeKind(g.business.call) ||
    ["dismissal", "retention"].includes(g.business.call));

export function availability(s: Staff) {
  if (s.wait) return "Joins in " + weeks(s.wait);
  if (s.off)
    return [
      s.away || "Away",
      s.weeksAway > 0 && weeks(s.weeksAway) + " left",
      s.covered && "Agency cover",
    ]
      .filter(Boolean)
      .join(" · ");
  if (hourly(s.lastCare)) return "Queued";
  return s.over ? "Overtime" : "Available";
}

function Level({ label, value }: { label: string; value: number }) {
  const amount = Math.round(value);
  return (
    <span className="crewLevel" data-low={amount < 40}>
      <span>
        {label} <b>{amount}</b>
      </span>
      <span className="crewTrack" aria-hidden="true">
        <span style={{ width: amount + "%" }} />
      </span>
    </span>
  );
}

const crewActions = actions.filter(({ key }) => hourly(key) || key === "leave");

function AdvanceHour() {
  return (
    <button type="button" className="primary" onClick={() => advanceHour()}>
      Advance 1 hour
    </button>
  );
}

export function CareActions({
  g,
  s,
  full = false,
}: {
  g: Game;
  s: Staff;
  full?: boolean;
}) {
  if (s.off)
    return (
      <div className="crewHint" role="status">
        {s.lastCare === "leave" && <>{s.note} </>}
        Pay continues at {weeklyPay(s)}.
        {s.covered && (
          <>
            {" "}
            Agency cover costs £{s.coverRate.toLocaleString("en-GB")} a week.
          </>
        )}
      </div>
    );
  const action = actions.find((a) => a.key === s.lastCare);
  if (action && hourly(action.key))
    return (
      <div className="crewQueued">
        <div role="status">
          <b>Queued · {action.label}</b>
          <small>{action.detail}</small>
        </div>
        <div className="crewSummary">
          <AdvanceHour />
          <small>
            {g.simple
              ? "Or choose Play live on your desk."
              : "Or resume the clock."}
          </small>
        </div>
      </div>
    );
  const choices = (full ? actions : crewActions).map((action) => ({
    ...action,
    blocked: actionBlock(g, s, action.key),
  }));
  const blocked = choices.every((a) => a.blocked === choices[0].blocked)
    ? choices[0].blocked
    : "";
  return (
    <div className="crewCare">
      <div className="crewHint" role="status">
        {action ? (
          <>{s.note || action.label} · Done for this week</>
        ) : (
          blocked ||
          (full
            ? "One quick action per hour. Other actions take the week."
            : "One quick action per hour, or a week of paid leave.")
        )}
      </div>
      {!blocked && !action && (
        <div className="crewOptions">
          {choices.map(({ key, label, price, detail, blocked }) => {
            const name = price
              ? label + " · £" + price.toLocaleString("en-GB")
              : label;
            return (
              <button
                key={key}
                type="button"
                disabled={!!blocked}
                aria-label={name}
                aria-describedby={"care-" + s.id + "-" + key}
                onClick={() => update((state) => doAction(state, s.id, key))}
              >
                <span>{name}</span>
                <small id={"care-" + s.id + "-" + key}>
                  {blocked || (
                    <>
                      {full && !hourly(key) && <b>Weekly · </b>}
                      {detail}
                    </>
                  )}
                </small>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Crew({ g }: { g: Game }) {
  const [open, setOpen] = useState(() => useGame.getState().selected);
  const queued = g.team.filter((s) => !s.off && hourly(s.lastCare));
  const current = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    current.current?.scrollIntoView({ block: "nearest" });
  }, [open]);
  return (
    <div className="crewList">
      <div className="crewSummary">
        <b>
          {g.team.filter((s) => !s.off && !s.wait).length} of {g.team.length}{" "}
          available
        </b>
        <button type="button" onClick={() => panel("Team")}>
          Manage team
        </button>
      </div>
      {queued.length > 0 && !queued.some((s) => s.id === open) && (
        <div className="crewSummary crewQueued">
          <span>{queued.length} queued for the next hour</span>
          <AdvanceHour />
        </div>
      )}
      {!g.team.length && <p>Hire your first employee in Manage team.</p>}
      {g.team.map((s) => {
        const expanded = open === s.id;
        return (
          <div
            key={s.id}
            className="crewItem"
            ref={expanded ? current : undefined}
          >
            <button
              type="button"
              className="crewRow"
              aria-expanded={expanded}
              aria-controls={expanded ? "crew-" + s.id : undefined}
              onClick={() => setOpen(expanded ? -1 : s.id)}
            >
              <Portrait id={s.id} look={s.look} photo={s.face} />
              <span className="crewName">
                <b>{staffName(s)}</b>
                <small>{s.communityTitle || roles[s.dep][s.role]}</small>
              </span>
              <span
                className="crewStatus"
                data-away={s.off || !!s.wait}
                data-queued={hourly(s.lastCare)}
                data-long={s.off && s.weeksAway > 0}
              >
                {availability(s)}
                <small className="crewPressure" data-high={s.pressure >= 60}>
                  Pressure {s.pressure}
                </small>
              </span>
              <span className="crewExpand" aria-hidden="true">
                {expanded ? "−" : "+"}
              </span>
              <span className="crewLevels">
                <Level label="Energy" value={s.energy} />
                <Level label="Focus" value={s.needs[3]} />
                <Level label="Morale" value={s.morale} />
              </span>
            </button>
            {expanded && (
              <div id={"crew-" + s.id} className="crewDetails">
                <CareActions g={g} s={s} />
                <div className="crewSummary">
                  <small>{!s.off && !s.wait && weeklyPay(s)}</small>
                  <button
                    type="button"
                    onClick={() => ui({ panel: "Person", selected: s.id })}
                  >
                    Full profile
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
