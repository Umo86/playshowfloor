import React from "react";
import {
  type Game,
  hire,
  payroll,
  report,
  turnout,
  sold,
  mix,
} from "./engine/game";
import { runningCosts, total } from "./engine/accounts";
import { dateInfo, types } from "./data/config";
import { venues } from "./data/venues";
import { area, gb } from "./Setup";
import { capacity } from "./engine/formulas";
import { Mark } from "./Brand";
export function Explainer({ g }: { g: Game }) {
  const r = report(g),
    t = types[g.type],
    v = venues[g.venue],
    cap = capacity(g.gross);
  return (
    <div>
      <div className="row">
        <Mark logo={g.logo} size={48} />
        <h3>
          {g.name} · {g.season} {g.year}
        </h3>
      </div>
      <p>
        A planning week lasts 40 seconds. Pause at any time or skip directly to
        the next report.
      </p>
      <p>Reputation {Math.round(g.rep)}/100</p>
      <details>
        <summary>
          Stands · {g.stands.length} signed · {area(g, sold(g))}
        </summary>
        <p>
          {v.name} gives you {area(g, cap)} to sell. The rest is for aisles,
          services and features. Each salesperson has 12 conversations per week.
          They convert more when early registrations are strong and the asking
          price is competitive.
        </p>
        <p>
          Your price is {gb(g.price)} per sqm against {gb(t.reference)} for{" "}
          {t.name}. Sales materials and support add{" "}
          {Math.round(15 * Math.min(1, (g.budgets[2] / 60000) * mix(g, 2)))}% to
          conversion. The date is marked {dateInfo(g.date)}.
        </p>
      </details>
      <details>
        <summary>
          Registered · {Math.round(g.regs).toLocaleString("en-GB")} · Expected
          visitors {r.visitors.toLocaleString("en-GB")}
        </summary>
        <p>
          Marketing has spent {gb(g.spent[0])}. A balanced mix reaches more of
          the {t.audience.toLocaleString("en-GB")} potential visitors. We expect
          45% to turn up, adjusted by {Math.round(100 * turnout(g) - 100)}% for
          venue, date, price and events.
        </p>
      </details>
      <details>
        <summary>
          Cash · {gb(g.cash)} · {gb(r.income)} stand contracts
        </summary>
        <p>
          Opening cash {gb(g.opening)} plus {gb(g.received)} collected, less{" "}
          {gb(g.cost)} spent.{" "}
          {g.loan ? "The loan adds £100,000 until settlement." : ""}
        </p>
        <p>
          The business costs {gb(total(runningCosts(g)))} per week, including{" "}
          {gb(payroll(g))} in salaries. Hire paid {gb(g.paidHire)} of{" "}
          {gb(hire(g))}. Deposits cover a quarter of stand value. The rest falls
          due at week 12.
        </p>
      </details>
      <details>
        <summary>
          Operations · {Math.round(r.op.quality * 100)}% quality
        </summary>
        <p>
          Current stand sales need {gb(r.op.need)} and about{" "}
          {Math.ceil(r.sqm * 0.06 + 20)} skill points. The budget covers
          suppliers and the team handles delivery. A shortfall could cost{" "}
          {gb(r.op.emergencyCost + r.op.refunds)} in emergency work and refunds.
        </p>
      </details>
      <details>
        <summary>
          Exhibitor score · {Math.round(r.score)}/100 · Visitor score{" "}
          {Math.round(r.visitorScore)}/100
        </summary>
        <p>
          Exhibitors want {t.wanted} visitors per sqm. The current figure is{" "}
          {(r.visitors / Math.max(1, r.sqm)).toFixed(1)}. Operations, pricing
          and layout also count. Event decisions have contributed {g.bonus}{" "}
          points. Visitors judge operations and how well the team handled
          problems.
        </p>
        <p>
          Projected rebooking {Math.round(100 * r.rebook)}%. Returning
          exhibitors sign at the next edition. Reputation averages the old
          rating and the exhibitor score.
        </p>
      </details>
    </div>
  );
}
