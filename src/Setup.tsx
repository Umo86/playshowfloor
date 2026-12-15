import { Community } from "./Community";
import { onWebsite } from "./players";
import { can, showTypes } from "./data/entitlements";
import React from "react";
import {
  ArrowRight,
  ArrowLeft,
  Dices,
  Check,
  Ticket,
  Building2,
} from "./Icons";
import { Producer } from "./Producer";
import { Portrait } from "./Pat";
import { colours, title, types, roles, traits } from "./data/config";
import { names, cvs } from "./data/people";
import {
  staffName,
  candidate,
  hire,
  payroll,
  sign,
  type Game,
} from "./engine/game";
import { edit, update, ui, pro } from "./store";
import { LogoEditor, Mark, makeLogo } from "./Brand";
import VenuePicker from "./VenuePicker";
import { Budgets } from "./Finance";
import { venues } from "./data/venues";
export const gb = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");
export const area = (g: Game, x: number) =>
  Math.round(x * (g.feet ? 10.7639 : 1)).toLocaleString("en-GB") +
  (g.feet ? " sq ft" : " sqm");
export function ink(bg: string) {
  return [1, 3, 5].reduce(
    (a, x, i) =>
      a +
      [0.2126, 0.7152, 0.0722][i] *
        ((parseInt(bg.slice(x, x + 2), 16) / 255 + 0.055) / 1.055) ** 2.4,
    0,
  ) > 0.179
    ? "#101715"
    : "#fff";
}
export function Team({ g }: { g: Game }) {
  return (
    <div>
      <h3>Team · {gb(payroll(g))} a week</h3>
      {onWebsite && <Community g={g} />}
      {can("customStaff") && (
        <button
          className="primary"
          onClick={() => ui({ panel: "Create colleague" })}
        >
          Create a team member
        </button>
      )}
      {g.team.map((s) => (
        <div className="split line" key={s.id}>
          <div>
            <div className="row">
              <Portrait id={s.id} look={s.look} />
              <b>{staffName(s)}</b> · {s.skill}
            </div>
            <small>
              {s.communityTitle || roles[s.dep][s.role]} · {gb(s.pay)}{" "}
              {s.wait ? " · joins in " + s.wait + " weeks" : ""}
            </small>
          </div>
          {g.phase === "setup" ? (
            <button
              onClick={() =>
                edit({ team: g.team.filter((x) => x.id !== s.id) })
              }
            >
              Remove
            </button>
          ) : (
            <button onClick={() => ui({ panel: "Person", selected: s.id })}>
              Meet
            </button>
          )}
        </div>
      ))}
      {roles.slice(0, g.edition > 1 ? 4 : 3).map((list, d) => (
        <details key={d}>
          <summary>
            Hire · {["Sales", "Marketing", "Operations", "Leadership"][d]}
          </summary>
          {Array.from({ length: 24 }, (_, i) => candidate(4 * i + d, d))
            .filter((s) => !g.team.some((x) => x.id === s.id))
            .slice(0, 6)
            .map((s, i) => {
              s.role = i % list.length;
              return (
                <div className="line" key={s.id}>
                  <div className="split">
                    <button
                      onClick={() => ui({ panel: "Candidate", selected: s.id })}
                    >
                      <Portrait id={s.id} look={s.look} />
                      {staffName(s)} · {s.skill}
                    </button>
                    <button
                      onClick={() =>
                        edit({
                          team: [
                            ...g.team,
                            { ...s, wait: g.phase === "setup" ? 0 : 3 },
                          ],
                        })
                      }
                    >
                      Hire · {gb(s.pay)}
                    </button>
                  </div>
                  {list[s.role]}
                  <small>
                    {s.traits.map((i) => traits[i]).join(" / ")} ·{" "}
                    {cvs[s.id % cvs.length]}
                  </small>
                </div>
              );
            })}
        </details>
      ))}
    </div>
  );
}
const steps = [
  "You’re the Event Director",
  "Show identity",
  "Show type",
  "Venue & dates",
  "Budget & team",
];
export function Setup({ g }: { g: Game }) {
  const n = g.step,
    field = (key: "name" | "strap" | "player" | "company", label: string) => (
      <label>
        {label}
        <input
          maxLength={key === "strap" ? 70 : 35}
          value={g[key]}
          onChange={(e) => edit({ [key]: e.target.value })}
        />
      </label>
    );
  function surprise() {
    const k = crypto.getRandomValues(new Uint16Array(1))[0],
      i = showTypes[k % showTypes.length];
    edit(
      [
        {
          player: names[k % names.length],
          company: ["Yard & Co", "Pavilion Works", "Big Door Events"][k % 3],
          avatar: can("organiser")
            ? g.avatar.map((_, i) => (k + i) % 2)
            : g.avatar,
        },
        {
          name: [
            "Future Works",
            "Assembly Weekend",
            "Made Here",
            "The Good Build",
          ][k % 4],
          brand: [colours[k % 8], colours[(k + 3) % 8]],
          logo: makeLogo(k % 4, k % 3, 0, [
            colours[k % 8],
            colours[(k + 3) % 8],
          ]),
        },
        { type: i, price: types[i].reference },
        {
          venue: k % 2,
          gross: 4000 + (k % 4) * 1000,
          date: 9 + (k % 13),
          days: 2 + (k % 3),
        },
        {
          budgets: [
            80000 + (k % 6) * 10000,
            130000 + (k % 5) * 10000,
            10000 + (k % 4) * 5000,
          ],
          team: [0, 0, 0, 1, 1, 2, 2].map((d, i) =>
            candidate((i + k) % 100, d, 50 + ((k + i * 7) % 24)),
          ),
        },
      ][n],
    );
  }
  return (
    <div className="setup">
      <aside>
        <div className="word">{title}</div>
        <div
          className="banner"
          style={{
            background: g.brand[0],
            color: ink(g.brand[0]),
            borderBottomColor: g.brand[1],
          }}
        >
          <Mark logo={g.logo} />
          <div>
            <strong>{g.name}</strong>
            <div>{g.strap}</div>
          </div>
        </div>
        <div className="badge">
          <div style={{ background: g.brand[1] }} />
          <Portrait id={-2} look={g.avatar} />
          <h3>{g.name}</h3>
          <b>{g.player}</b>
          <p>{g.company}</p>
          <div className="barcode" />
          <small>
            EVENT DIRECTOR · {g.season} {g.year}
          </small>
        </div>
        <div className="row">
          <Ticket size={18} />
          {types[g.type].name}
          <Building2 size={18} />
          {venues[g.venue].city}
        </div>
      </aside>
      <section className="paper">
        <div className="split">
          <small>CREATE A SHOW / 0{n + 1} OF 05</small>
          <button onClick={surprise}>
            <Dices size={17} /> Surprise me
          </button>
        </div>
        <div className="row my-4">
          {steps.map((s, i) => (
            <i key={s} className={"step " + (i <= n ? "done" : "")} />
          ))}
        </div>
        <h1>{steps[n]}</h1>
        <Producer key={n} g={g} />
        {n === 0 && (
          <>
            <div className="directorPass">
              <Portrait id={-2} look={g.avatar} />
              <div>
                <b>{g.player || "Your avatar"}</b>
                <small>
                  {traits[g.avatar[9]]} · {traits[g.avatar[10]]}
                </small>
              </div>
              <button onClick={() => ui({ panel: "Event Director" })}>
                Customise character
              </button>
            </div>
            <div className="directorFields">
              {field("player", "Your name")}
              {field("company", "Company name")}
            </div>
            <h3>Company logo</h3>
            <LogoEditor
              logo={g.companyLogo}
              change={(companyLogo) => edit({ companyLogo })}
              colours={g.brand}
            />
          </>
        )}
        {n === 1 && (
          <>
            {field("name", "Show name")}
            {field("strap", "Strapline")}
            <div className="row">
              {g.brand.map((c, i) => (
                <label key={i}>
                  {i ? "Accent" : "Main colour"}
                  <input
                    type="color"
                    value={c}
                    onChange={(e) =>
                      edit({
                        brand: g.brand.map((a, j) =>
                          i === j ? e.target.value : a,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <h3>Show logo</h3>
            <LogoEditor
              logo={g.logo}
              colours={g.brand}
              change={(logo) => edit({ logo })}
            />
          </>
        )}
        {n === 2 &&
          types.map(
            (t, i) =>
              (can("moreTypes") || showTypes.includes(i)) && (
                <button
                  key={i}
                  className={"choice " + (g.type === i ? "active" : "")}
                  onClick={() => edit({ type: i, price: t.reference })}
                >
                  <span>
                    {t.name}
                    <small>
                      {t.public ? "Public · paid entry" : "Trade · free entry"}{" "}
                      · £{t.reference} / sqm
                    </small>
                  </span>
                  {i === g.type && <Check />}
                </button>
              ),
          )}
        {n === 3 && <VenuePicker g={g} edit={edit} />}
        {n === 4 && (
          <>
            <p>
              {area(g, g.gross * 0.48)} to sell · {gb(hire(g) / 4)} due today
            </p>
            {g.stands.length > 0 && (
              <p>
                {g.stands.length} returning exhibitors. Book a large enough hall
                to keep them all. The last reservations are released if space
                runs out.
              </p>
            )}
            <Budgets g={g} edit={edit} />
            <Team g={g} />
          </>
        )}
        <footer className="split">
          <button
            onClick={() => (n ? edit({ step: n - 1 }) : ui({ home: true }))}
          >
            <ArrowLeft size={17} />
            Back
          </button>
          <button
            className="primary"
            disabled={
              !g.company.trim() ||
              !g.player.trim() ||
              !g.name.trim() ||
              (n === 4 && !g.team.length)
            }
            onClick={() => {
              if (n === 4) {
                update(sign);
                ui({ speed: 1 });
              } else edit({ step: n + 1 });
              document.querySelector(".setup section")?.scrollTo(0, 0);
            }}
          >
            {n === 4 ? "Book venue" : "Continue"}
            <ArrowRight size={18} />
          </button>
        </footer>
      </section>
    </div>
  );
}
