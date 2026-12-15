import { can } from "./data/entitlements";
import React from "react";
import type { Game } from "./engine/game";
import { report } from "./engine/game";
import { Explainer } from "./Explainer";
import { area, ink } from "./Setup";
import { offers } from "./data/editions";
import { months, types, title } from "./data/config";
import { venues } from "./data/venues";
import { nextEdition, achievements } from "./engine/progression";
import { exportFile } from "./platform";
import { fresh, restore, ui, notify } from "./store";

const gbp = (value: number) => `£${Math.round(value).toLocaleString("en-GB")}`;
const number = (value: number) => Math.round(value).toLocaleString("en-GB");

function gradeFor(score: number, visitorScore: number, net: number): string {
  const total =
    score * 0.56 +
    visitorScore * 0.3 +
    Math.max(-20, Math.min(20, net / 25_000)) * 0.7;
  return total >= 88
    ? "A"
    : total >= 76
      ? "B"
      : total >= 62
        ? "C"
        : total >= 48
          ? "D"
          : "E";
}

function insights(g: Game, r: ReturnType<typeof report>, net: number) {
  const working: string[] = [];
  const improve: string[] = [];
  working.push(
    r.sqm >= g.gross * 0.48 * 0.8
      ? `${Math.round((r.sqm / (g.gross * 0.48)) * 100)}% of saleable space filled. A busy floor is a good floor.`
      : `${number(r.sqm)} sqm sold, giving the show a solid footprint to build on.`,
  );
  working.push(
    `${number(r.visitors)} visitors came through the doors; registration created a real audience.`,
  );
  working.push(
    r.op.quality >= 0.9
      ? `Operations held together at ${Math.round(r.op.quality * 100)}% quality, with fewer expensive surprises.`
      : `The team delivered the show while juggling an operations quality score of ${Math.round(r.op.quality * 100)}%.`,
  );

  improve.push(
    r.score < 60
      ? `Exhibitor satisfaction landed at ${Math.round(r.score)}. Visitor density and stand value are the two levers to revisit.`
      : `Exhibitor satisfaction reached ${Math.round(r.score)}; a higher visitor-to-stand ratio could lift rebooking further.`,
  );
  improve.push(
    r.op.quality < 0.75
      ? `Operations were underfunded for this floor: ${gbp(r.op.refunds + r.op.emergencyCost)} in emergency costs and refunds followed.`
      : `Operations consumed ${gbp(r.op.refunds + r.op.emergencyCost)} in charges; keep an eye on the budget as the floor grows.`,
  );
  improve.push(
    net < 0
      ? `Cash fell by ${gbp(-net)} over the edition. Review the venue commitment and weekly overheads before expanding.`
      : r.rebook < 0.5
        ? `The rebooking rate was ${Math.round(r.rebook * 100)}%. Start those exhibitor conversations earlier next edition.`
        : `The rebooking rate reached ${Math.round(r.rebook * 100)}%. Keep the promises that earned it.`,
  );
  return { working, improve };
}

function downloadSummary(
  g: Game,
  grade: string,
  r: ReturnType<typeof report>,
  net: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [main = "#2b3a5b", accent = "#ffaf50"] = g.brand;
  ctx.fillStyle = "#fcfcfd";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = main;
  ctx.fillRect(0, 0, 28, canvas.height);
  ctx.fillStyle = accent;
  ctx.fillRect(28, 0, canvas.width - 28, 12);
  ctx.fillStyle = "#151d2d";
  ctx.font = "700 22px Trebuchet MS, Arial";
  ctx.fillText(title.toUpperCase() + "  /  EDITION RESULTS", 92, 78);
  ctx.font = "700 52px Trebuchet MS, Arial";
  ctx.fillText(g.name, 92, 145, 870);
  ctx.font = "500 20px Trebuchet MS, Arial";
  ctx.fillStyle = "#536a62";
  ctx.fillText(
    `${venues[g.venue].name}, ${venues[g.venue].city} · ${months[Math.floor((g.date * 12) / 52)]} ${g.year}`,
    92,
    181,
  );
  ctx.fillStyle = main;
  ctx.fillRect(92, 220, 1016, 2);
  ctx.fillStyle = "#151d2d";
  ctx.font = "700 26px Trebuchet MS, Arial";
  ctx.fillText(`${number(r.visitors)} visitors`, 92, 284);
  ctx.fillText(`${number(r.sqm)} sqm sold`, 92, 336);
  ctx.fillText(`${Math.round(r.score)} exhibitor score`, 92, 388);
  ctx.fillText(`${Math.round(r.rebook * 100)}% rebook rate`, 92, 440);
  ctx.fillText(`${gbp(net)} edition result`, 92, 492);
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.roundRect(925, 250, 150, 150, 32);
  ctx.fill();
  ctx.fillStyle = ink(main);
  ctx.font = "700 76px Trebuchet MS, Arial";
  ctx.textAlign = "center";
  ctx.fillText(grade, 1000, 350);
  ctx.textAlign = "left";
  ctx.fillStyle = "#65766e";
  ctx.font = "16px Trebuchet MS, Arial";
  ctx.fillText(
    `${types[g.type].name} · Edition ${g.edition} · ${g.year}`,
    92,
    560,
  );
  ctx.fillStyle = accent;
  ctx.fillRect(92, 586, 1016, 6);

  const save = () => {
    void exportFile(
      g.name + " results",
      canvas.toDataURL("image/png"),
      "png",
    ).catch(() => notify("Sharing cancelled or unavailable."));
  };
  if (g.logo) {
    const logo = new Image();
    logo.onload = () => {
      ctx.drawImage(logo, 1000, 75, 92, 92);
      save();
    };
    logo.onerror = save;
    logo.src = g.logo;
  } else save();
}

export function Results({ g }: { g: Game }) {
  const r = report(g);
  const net = g.received - g.cost;
  const grade = gradeFor(r.score, r.visitorScore, net);
  const progress = insights(g, r, net);
  const earned = achievements(g);
  const isLost = g.phase === "lost";
  const headline = isLost
    ? `${g.name} folds before opening day`
    : net >= 0
      ? `${g.name} turns a tidy profit as exhibitors line up to return`
      : `${g.name} brings the crowds, but the final invoice steals the last word`;

  return (
    <div className="centre results-page">
      <style>{`
      .results-page{--r-ink:#151d2d;--r-teal:#2b3a5b;--r-paper:#fcfcfd;--r-gold:#ffaf50;padding:18px;overflow:auto;align-items:flex-start}
      .results-page .paper{width:min(800px,96vw);max-height:96dvh;padding:26px 30px 28px;border:1px solid #e8dec9;animation:r-arrive .55s cubic-bezier(.2,.8,.2,1) both}
      @keyframes r-arrive{from{opacity:0;transform:translateY(18px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
      .r-mast{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:2px solid #d8e0d4;padding-bottom:12px}
      .r-brand{display:flex;align-items:center;gap:10px;min-width:0}.r-brand img{width:54px;height:54px;object-fit:contain;border-radius:8px;background:#f3eddf}.r-kicker{font-size:10px;font-weight:900;letter-spacing:.14em;color:#64756e}.r-edition{font-size:11px;text-align:right;color:#61756e}
      .r-title{font-size:clamp(25px,4vw,39px);line-height:1.02;letter-spacing:-.04em;margin:18px 0 5px;color:var(--r-ink)}.r-byline{margin:0;color:#5d7169;font-size:13px}
      .r-banner{display:grid;grid-template-columns:1fr auto;align-items:center;gap:14px;margin:17px 0 14px;padding:16px 18px;background:#edf0f6;border-left:5px solid var(--r-teal);border-radius:0 13px 13px 0;animation:r-banner .7s .14s both}
      @keyframes r-banner{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}
      .r-banner strong{display:block;font:800 18px/1.2 system-ui,sans-serif;color:var(--r-ink)}.r-banner span{font-size:11px;color:#61756e;display:block;margin-top:4px}.r-grade{display:grid;place-items:center;width:66px;height:66px;border-radius:18px;background:var(--r-teal);color:#fcfcfd;font-size:35px;font-weight:900;transform:rotate(3deg);box-shadow:0 4px 0 #151d2d20}
      .r-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}.r-metric{background:#edf0f6;border:1px solid #dee3ec;border-radius:10px;padding:10px 11px;min-width:0;animation:r-metric .45s both}.r-metric:nth-child(2){animation-delay:.06s}.r-metric:nth-child(3){animation-delay:.12s}.r-metric:nth-child(4){animation-delay:.18s}@keyframes r-metric{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
      .r-metric b{display:block;font-size:20px;color:var(--r-teal);line-height:1.1}.r-metric small{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:#65766e;margin-top:4px}
      .r-finance{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:15px 0}.r-ledger{background:#ffffff;border:1px solid #dee3ec;border-radius:11px;padding:11px 13px}.r-ledger h3{font-size:13px;margin:0 0 5px}.r-ledger-row{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dotted #d8d3c6;font-size:11px}.r-ledger-row:last-child{border:0}.r-total{font-weight:900;color:var(--r-teal);font-size:13px}
      .r-insights{display:grid;grid-template-columns:1fr 1fr;gap:13px;margin:14px 0}.r-insight{padding:12px;border-radius:11px;background:#edf3e8}.r-insight.down{background:#f7e9dc}.r-insight h3{font-size:13px;margin:0 0 7px}.r-insight ul{padding-left:16px;margin:0;font-size:13px;line-height:1.5}.r-insight li{margin:4px 0}
      .r-awards{background:#edf0f6;border-radius:10px;padding:10px 12px;margin:12px 0}.r-awards h3{font-size:13px;margin:0 0 6px}.r-pills{display:flex;flex-wrap:wrap;gap:5px}.r-pill{font-size:10px;padding:4px 8px;background:#ffffff;border:1px solid #e0d5be;border-radius:99px}.r-none{font-size:10px;color:#66786f;margin:0}
      .r-actions{display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid #dbe0d4;padding-top:14px;margin-top:12px}.r-actions button{font-size:12px}.r-primary{background:var(--r-teal);color:#fcfcfd;border-color:var(--r-teal)}.r-warn{background:#fff3e6}.r-footnote{font-size:9px;color:#708078;margin:10px 0 0}
      @media(max-width:560px){.results-page{padding:8px}.results-page .paper{padding:17px 15px}.r-metrics{grid-template-columns:repeat(2,1fr)}.r-finance,.r-insights{grid-template-columns:1fr;gap:8px}.r-banner{padding:12px}.r-title{font-size:28px}.r-actions button{flex:1 1 45%}}
      @media(prefers-reduced-motion:reduce){.results-page *{animation:none!important}}
    `}</style>
      <section className="paper">
        <div className="r-mast">
          <div className="r-brand">
            {g.logo && <img src={g.logo} alt="Show logo" />}
            <div>
              <div className="r-kicker">
                {title.toUpperCase()} · EDITION REPORT
              </div>
              <strong>{g.company}</strong>
            </div>
          </div>
          <div className="r-edition">
            {g.year} · Edition {g.edition}
            <br />
            {venues[g.venue].city}
          </div>
        </div>
        <h1 className="r-title">
          {isLost ? "The doors stayed shut." : "Show complete."}
        </h1>
        <p className="r-byline">
          {g.name} · {types[g.type].name} · {venues[g.venue].name}
        </p>
        {!isLost && (
          <details>
            <summary>Director’s decisions · {g.rulings.length}</summary>
            {g.rulings.map((r) => (
              <p key={r.stage ?? r.week}>
                <b>
                  {r.stage ?? "Week " + r.week} · {r.title}
                </b>
                <br />
                {r.label}
              </p>
            ))}
          </details>
        )}
        <div className="r-banner">
          <div>
            <strong>“{headline}.”</strong>
            <span>
              Imaginary trade press · {months[Math.floor((g.date * 12) / 52)]}{" "}
              {g.year}
            </span>
          </div>
          <div className="r-grade" aria-label={`Final grade ${grade}`}>
            {grade}
          </div>
        </div>

        {isLost ? (
          <p>
            {g.red >= 4
              ? "Four weeks below the −£50,000 credit limit ended this edition."
              : "The show was cancelled. Venue instalments were forfeited and stand payments returned."}{" "}
            Cash {gbp(g.cash)} · Costs {gbp(g.cost)} · Venue paid{" "}
            {gbp(g.paidHire)}
          </p>
        ) : (
          <>
            <div className="r-metrics">
              <div className="r-metric">
                <b>{number(r.visitors)}</b>
                <small>Visitors</small>
              </div>
              <div className="r-metric">
                <b>{area(g, r.sqm)}</b>
                <small>Space sold</small>
              </div>
              <div className="r-metric">
                <b>{Math.round(r.score)} / 100</b>
                <small>Exhibitor score</small>
              </div>
              <div className="r-metric">
                <b>{Math.round(r.rebook * 100)}%</b>
                <small>Rebook rate</small>
              </div>
            </div>

            <p>
              Visitor score <b>{Math.round(r.visitorScore)}/100</b> · Reputation{" "}
              <b>{Math.round(r.rep)}/100</b>
            </p>
            <div className="r-finance">
              <div className="r-ledger">
                <h3>Income</h3>
                {g.floorIncome > 0 && (
                  <div className="r-ledger-row">
                    <span>Café, fit-outs and growth awards</span>
                    <b>{gbp(g.floorIncome)}</b>
                  </div>
                )}
                <div className="r-ledger-row">
                  <span>Stand sales</span>
                  <b>{gbp(r.income)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Sponsorship</span>
                  <b>{gbp(r.sponsor)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Tickets / conference</span>
                  <b>{gbp(r.tickets)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Exhibitor extras</span>
                  <b>{gbp(r.extras)}</b>
                </div>
                {g.deals.length > 0 && (
                  <div className="r-ledger-row">
                    <span>Commercial deals</span>
                    <b>{gbp(g.deals.reduce((v, i) => v + offers[i].fee, 0))}</b>
                  </div>
                )}
                <div className="r-ledger-row r-total">
                  <span>Total income</span>
                  <b>{gbp(g.received)}</b>
                </div>
              </div>
              <div className="r-ledger">
                <h3>Costs and result</h3>
                {g.floorCost > 0 && (
                  <div className="r-ledger-row">
                    <span>Hall packages and upgrades</span>
                    <b>{gbp(g.floorCost)}</b>
                  </div>
                )}
                <div className="r-ledger-row">
                  <span>Total costs</span>
                  <b>{gbp(g.cost)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Including emergencies / refunds</span>
                  <b>{gbp(r.op.refunds + r.op.emergencyCost)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Including build and supply</span>
                  <b>{gbp(r.production)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Opening cash</span>
                  <b>{gbp(g.opening)}</b>
                </div>
                <div className="r-ledger-row">
                  <span>Closing cash</span>
                  <b>{gbp(g.cash)}</b>
                </div>
                <div className="r-ledger-row r-total">
                  <span>Edition result</span>
                  <b>
                    {net < 0 ? "−" : "+"}
                    {gbp(Math.abs(net))}
                  </b>
                </div>
              </div>
            </div>

            <div className="r-insights">
              <div className="r-insight">
                <h3>Three things that worked</h3>
                <ul>
                  {progress.working.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="r-insight down">
                <h3>Three things to improve</h3>
                <ul>
                  {progress.improve.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <details>
              <summary>How the numbers were calculated</summary>
              <Explainer g={g} />
            </details>
            <div className="r-awards">
              <h3>Awards and milestones</h3>
              <div className="r-pills">
                {[...g.awards, ...earned].length ? (
                  [...new Set([...g.awards, ...earned])].map((item) => (
                    <span className="r-pill" key={item}>
                      {item}
                    </span>
                  ))
                ) : (
                  <p className="r-none">
                    No awards this time. Pat says it builds character.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
        <div className="r-actions">
          <button
            className="r-primary"
            onClick={() => downloadSummary(g, grade, r, net)}
          >
            Download share card · PNG
          </button>
          <button onClick={() => ui({ panel: "Files" })}>Files</button>
          {!isLost && can("furtherEditions") && (
            <>
              <button onClick={() => restore(nextEdition(g, false))}>
                Next edition
              </button>
              <button onClick={() => restore(nextEdition(g, true))}>
                Launch second show
              </button>
            </>
          )}
          {isLost && (
            <button className="r-warn" onClick={() => restore(fresh())}>
              Start fresh
            </button>
          )}
        </div>
        <p className="r-footnote">
          Venue names and approximate sizes are real. Prices, availability and
          events are fictional. Not affiliated with or endorsed by any venue.
        </p>
      </section>
    </div>
  );
}
