import { SalesMap } from "./SalesMap";
import { listed } from "./engine/layout";
import { expansion, expand } from "./engine/tycoon";
import React, { useMemo, useState } from "react";
import { World } from "./World";
import { Hall } from "./Hall";
import { Mark } from "./Brand";
import {
  ArrowRight,
  Users,
  Landmark,
  Building2,
  LayoutGrid,
  Play,
  Pause,
  Check,
} from "./Icons";
import { area, gb } from "./Setup";
import { panel, setSpeed, ui, update, useGame } from "./store";
import { forecast, staffName, sold, type Game } from "./engine/game";
import { seasonName } from "./engine/calendar";
import { capacity } from "./engine/formulas";
import { week } from "./engine/planning";
import { advanceStage, stage } from "./engine/show";
import { briefing, rule } from "./engine/director";

const amount = (n: number) => (n < 0 ? "−" : "") + gb(Math.abs(n));
const route = ["Sales", "Build-up", "Show days", "Breakdown"];

function crewAlert(g: Game) {
  const team = g.team.filter((s) => !s.wait);
  const absent = team.filter((s) => s.off);
  const low = team
    .filter((s) => !s.off)
    .flatMap((s) => [
      { s, stat: "focus", level: s.needs[3] },
      { s, stat: "energy", level: s.energy },
      { s, stat: "morale", level: s.morale },
    ])
    .sort((a, b) => a.level - b.level)[0];
  if (low && low.level < 49)
    return {
      id: low.s.id,
      label:
        staffName(low.s).split(" ")[0] +
        " · " +
        Math.round(low.level) +
        "% " +
        low.stat,
    };
  if (absent.length)
    return {
      id: absent[0].id,
      label:
        absent.length > 1
          ? absent.length + " staff away"
          : staffName(absent[0]).split(" ")[0] +
            " · " +
            absent[0].away.toLowerCase(),
    };
}

export function ShowOffice({ g, build }: { g: Game; build: () => void }) {
  const plan = g.phase === "plan";
  const b = briefing(g),
    speed = useGame((s) => s.speed),
    estimate = useMemo(() => forecast(g), [g]);
  const progress = plan
    ? 0
    : g.phase === "build"
      ? 1
      : g.phase === "open"
        ? 2
        : 3;
  const pct = Math.min(100, Math.round((100 * sold(g)) / capacity(g.gross)));
  const alert = crewAlert(g);
  const last = g.rulings.at(-1);
  const fresh = last && last.stage === stage(g);
  const first = g.week === g.planningWeeks;
  const needStands =
    g.customPlan && !g.items.some(listed) && capacity(g.gross) - sold(g) >= 4;
  const target = ["withdrawal", "invoice"].includes(g.business.call)
    ? g.business.target
    : fresh
      ? last.standId
      : undefined;
  const [view, switchView] = useState<{ week: number; map: boolean }>();
  const map =
    plan &&
    (view?.week === g.week
      ? view.map
      : target !== undefined ||
        b?.kind === "suppliers" ||
        (!b && (needStands || pct >= 88)));
  const extra = expansion(g);
  const canGrow =
    plan && !b && pct >= 88 && extra.room && g.cash >= extra.deposit;
  const showGrowth = canGrow || needStands;

  const next = plan
    ? g.week <= 6
      ? "Start build-up"
      : first
        ? "Sell stands"
        : "Continue sales"
    : g.phase === "build"
      ? "Open the doors"
      : g.phase === "open"
        ? "Pack up"
        : "See profit";
  const crew = () => ui({ panel: "Crew", selected: alert?.id ?? -1 });
  return (
    <div className="deskGame">
      <div className="deskTop">
        <div className="deskName">
          <Mark logo={g.logo} size={40} />
          <div>
            <strong>{g.name}</strong>
            <span>{seasonName(g)}</span>
          </div>
        </div>
        <div className="deskNav">
          {plan && (
            <button onClick={build}>
              <LayoutGrid size={18} />
              Floor plan
            </button>
          )}
          <button onClick={() => panel("Finance")}>
            <Landmark size={18} />
            Finance
          </button>
          <button onClick={crew}>
            <Users size={18} />
            Crew{alert && <i />}
          </button>
          {plan && (
            <button onClick={() => panel("Office")}>
              <Building2 size={18} />
              Office
            </button>
          )}
          <button onClick={() => panel("More")}>More</button>
        </div>
      </div>
      <div className="deskView">
        <div className="deskSteps">
          {route.map((r, i) => (
            <span
              key={r}
              data-status={
                progress === i ? "here" : progress > i ? "done" : "next"
              }
            >
              {progress > i ? <Check size={14} /> : <i>{i + 1}</i>}
              {r}
            </span>
          ))}
        </div>
        <div className="deskScene">
          {map ? (
            <SalesMap
              key={g.week}
              g={g}
              target={target}
              build={build}
              back={() => switchView({ week: g.week, map: false })}
            />
          ) : plan || g.phase === "post" ? (
            <World g={g} home={false} />
          ) : (
            <Hall live key={g.phase} g={g} />
          )}
          {plan && !map && (
            <button
              className="viewPlan"
              onClick={() => switchView({ week: g.week, map: true })}
            >
              <LayoutGrid size={16} />
              View hall
            </button>
          )}
          {plan && !map && alert && (
            <button className="deskAlert" onClick={crew}>
              <Users size={16} />
              {alert.label}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
      <div className="deskSheet">
        <div className="deskMoney">
          <div>
            <div className="deskKicker">Projected profit</div>
            <strong data-loss={estimate.profit < 0}>
              {amount(estimate.profit)}
            </strong>
          </div>
          <div>
            <div className="deskKicker">Cash</div>
            <b>{amount(g.cash)}</b>
          </div>
        </div>
        <div className="deskSums">
          <span>
            Income <b>{gb(estimate.income)}</b>
          </span>
          <span>
            Costs <b>{gb(estimate.costs)}</b>
          </span>
        </div>
        <div className="deskSales">
          <div>
            <strong>{pct}% sold</strong>
            <span>
              {g.stands.length} stands · {area(g, sold(g))}
            </span>
          </div>
          <div className="deskTrack">
            <div style={{ width: pct + "%" }} />
          </div>
        </div>
        {g.cash < 0 && !g.loan && (
          <button onClick={() => panel("Inbox")}>Low cash · View loan</button>
        )}
        <div className="deskCall" key={stage(g) + b?.title}>
          <div className="deskKicker">
            <span>
              {plan
                ? g.week + (g.week === 1 ? " week" : " weeks") + " to go"
                : stage(g)}
            </span>{" "}
            {b?.source === "Team"
              ? b.detail
              : b?.kind === "programme"
                ? "Marketing"
                : b?.kind === "suppliers"
                  ? "Operations"
                  : b
                    ? "Your call"
                    : fresh
                      ? "Confirmed"
                      : ""}
          </div>
          {b ? (
            <>
              <h2>{b.title}</h2>
              <p>{b.text}</p>
              {b.kind === "suppliers" && (
                <button
                  className="compareBids"
                  onClick={() => panel("Compare quotes")}
                >
                  Compare all six services
                </button>
              )}
              {b.choices.map((c, i) => (
                <button
                  key={i}
                  className="deskChoice"
                  onClick={() => update((s) => rule(s, i))}
                >
                  <span>
                    {c.label}
                    {!!c.cash && (
                      <b>
                        {c.cash > 0 ? "+" : ""}
                        {amount(c.cash)}
                      </b>
                    )}
                  </span>
                  {c.outcome && <small>{c.outcome}</small>}
                </button>
              ))}
            </>
          ) : (
            <>
              <h2>
                {fresh
                  ? last.label
                  : needStands
                    ? "All your stands sold"
                    : canGrow
                      ? "Room to grow?"
                      : first
                        ? "Fill the hall"
                        : "Keep selling"}
              </h2>
              <p>
                {fresh
                  ? last.outcome
                  : needStands
                    ? "Publish more stands to keep selling. Choose Fill space in the floor plan for a quick layout."
                    : canGrow
                      ? "Keep this hall or lease more space to bring in extra exhibitors."
                      : first
                        ? "Your team sells stands at " +
                          gb(g.price) +
                          " per m². Change the rate in Finance or design your own floor plan."
                        : "Your sales team will keep taking bookings until the next decision."}
              </p>
              {plan &&
                showGrowth &&
                (needStands ? (
                  <button className="compareBids" onClick={build}>
                    Add stands to the floor plan
                  </button>
                ) : (
                  <button
                    className="deskChoice deskExpand"
                    onClick={() => {
                      update((s) => expand(s));
                      switchView({ week: g.week, map: true });
                    }}
                  >
                    <span>
                      Add 480 m² to sell <b>−{gb(extra.deposit)}</b>
                    </span>
                    <small>
                      {gb(extra.price)} total rent including today’s payment
                    </small>
                  </button>
                ))}
              <button
                className="deskNext"
                onClick={() => {
                  ui({ speed: 0 });
                  update((s) =>
                    s.phase === "plan" ? week(s, true) : advanceStage(s),
                  );
                }}
              >
                {next}
                <ArrowRight />
              </button>
              {plan && (
                <div className="deskTime">
                  <button
                    onClick={() => {
                      ui({ speed: 0 });
                      update((s) => week(s));
                    }}
                  >
                    Advance 1 week
                  </button>
                  <button onClick={() => setSpeed(speed ? 0 : 1)}>
                    {speed ? <Pause size={15} /> : <Play size={15} />}
                    {speed
                      ? "Pause · " + (40 - Math.floor(g.clock)) + "s"
                      : "Play live"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function MoreTools({ g }: { g: Game }) {
  const tools = [
    "Files",
    "Career",
    "Inbox",
    "Event Director",
    ...(g.phase === "plan" ? ["Team", "Office"] : []),
    ...(!briefing(g) ? ["Director’s desk"] : []),
  ];
  return (
    <div className="deskTools">
      {tools.map((t) => (
        <button key={t} onClick={() => panel(t)}>
          {t}
          <ArrowRight size={16} />
        </button>
      ))}
    </div>
  );
}
