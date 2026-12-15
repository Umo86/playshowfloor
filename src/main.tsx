import { Builder } from "./Builder";
import { liveSales } from "./engine/tycoon";
import { Visitor } from "./Crowd";
import { ShowDay, Rota } from "./ShowDay";
import { DirectorDesk } from "./Director";
import { briefing } from "./engine/director";
import { can, saveSlots, review } from "./data/entitlements";
import { week, lead } from "./engine/planning";
import { tick } from "./engine/office";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  Play,
  Pause,
  FastForward,
  Users,
  Landmark,
  LayoutGrid,
  FolderOpen,
  X,
  Mail,
  ChevronsRight,
  Plus,
} from "./Icons";
import { title, rules } from "./data/config";
import { venues } from "./data/venues";
import { names } from "./data/people";
import { capacity } from "./engine/formulas";
import {
  type Game,
  sign,
  settle,
  sold,
  report,
  encode,
  decode,
  money,
  moodName,
} from "./engine/game";
import {
  useGame,
  ui,
  edit,
  update,
  panel,
  restore,
  read,
  save,
  fresh,
  notify,
} from "./store";
import { Setup, Team, gb, area, ink } from "./Setup";
import { Finance } from "./Finance";
import { Mark } from "./Brand";
import "./style.css";
import { exportFile } from "./platform";
import { Results } from "./Results";
import { Explainer } from "./Explainer";
import { Pat, Portrait, sound } from "./Pat";
import { editions } from "./data/editions";
import { edition, pro, setSpeed } from "./store";
import { Characters } from "./Characters";
import { staffName } from "./engine/game";
import { Person, Furnish } from "./StaffUI";
import { Preview } from "./World";
import { avatar } from "./models";
import { World } from "./World";
document.title = title;
function Files({ g }: { g: Game }) {
  const [slots, setSlots] = useState<(Game | null)[]>([]);
  function load() {
    Promise.all(saveSlots(slots.filter(Boolean).length).map(read)).then(
      setSlots,
    );
  }
  useEffect(load, []);
  return (
    <>
      <h3>{editions[edition].name} edition</h3>
      <p>
        A planning week lasts 40 seconds. Skip weeks and accelerate time freely.
      </p>
      <p>Autosaves and manual slots stay on this device.</p>
      {saveSlots(slots.filter(Boolean).length).map((i, j) => (
        <div className="split line" key={i}>
          <div>
            {i} · {slots[j]?.name || "Empty slot"}
            <small>
              {slots[j] &&
                slots[j]?.phase + " · " + slots[j]?.week + " weeks left"}
            </small>
          </div>
          <div className="row">
            <button
              onClick={() => {
                if (!slots[j] || confirm("Replace this slot?"))
                  save(g, i).then(load);
              }}
            >
              Save
            </button>
            {slots[j] && (
              <button onClick={() => restore(slots[j]!)}>Load</button>
            )}
          </div>
        </div>
      ))}
      <div className="row my-4">
        <button
          onClick={() =>
            exportFile(g.name, encode(g), "json").catch(() =>
              notify("Export cancelled or unavailable."),
            )
          }
        >
          Export save
        </button>
        <label>
          Import save
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              try {
                const f = e.target.files?.[0];
                if (f) {
                  if (f.size > 12000000) throw Error("Too large");
                  const loaded = decode(await f.text());
                  if (
                    !can("extraModes") &&
                    (loaded.team.some((s) => s.customName) ||
                      ![
                        "plan",
                        "build",
                        "open",
                        "close",
                        "post",
                        "setup",
                        "results",
                        "lost",
                      ].includes(loaded.phase) ||
                      loaded.card >= 0 ||
                      loaded.opening > rules.cash ||
                      loaded.mode === 2 ||
                      loaded.deals.length)
                  ) {
                    notify("This save uses content outside this edition.");
                    return;
                  }
                  restore(loaded);
                }
              } catch {
                notify("Could not read that save.");
              }
            }}
          />
        </label>
      </div>
      <button onClick={() => edit({ feet: !g.feet })}>
        Area · {g.feet ? "sq ft" : "sqm"}
      </button>{" "}
      <button onClick={() => edit({ low: !g.low })}>
        Detail · {g.low ? "Low" : "Full"}
      </button>
      <button onClick={() => edit({ sound: !g.sound })}>
        Sound · {g.sound ? "On" : "Off"}
      </button>
      <hr />
      <button
        onClick={() => {
          if (
            confirm(
              "Start again? Save to a manual slot first to keep this show.",
            )
          ) {
            restore(fresh());
            ui({ home: true });
          }
        }}
      >
        <Plus size={16} />
        New game
      </button>
    </>
  );
}
function advance(run = false) {
  if (briefing(useGame.getState().g)) {
    panel("Director’s desk");
    return;
  }
  update((g) => week(g, run));
}
function App() {
  const { g, ready, home, panel: p, selected, speed, notice } = useGame();
  const pending = !!briefing(g);
  const [design, setDesign] = useState(false);
  useEffect(() => {
    if (g.phase !== "plan") setDesign(false);
  }, [g.phase]);
  useEffect(() => {
    if (pending && ready && !home)
      ui({ speed: 0, notice: "", panel: "Director’s desk" });
  }, [pending, g.phase, g.day, g.period, g.week, ready, home]);
  useEffect(() => {
    if (
      p ||
      pending ||
      g.card >= 0 ||
      g.incidents.length ||
      !speed ||
      g.phase !== "plan" ||
      home
    )
      return;
    const t = setInterval(() => {
      if (document.hidden) return;
      const now = useGame.getState().g.clock + speed;
      if (now >= review.seconds) {
        advance();
        if (!design) ui({ speed: 0 });
      } else
        update((s) => {
          tick(s, speed);
          if (design || s.customPlan) liveSales(s);
        });
    }, 1000);
    return () => clearInterval(t);
  }, [p, speed, g.phase, home, g.card, g.incidents.length, pending, design]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") panel("");
      if (
        e.code === "Space" &&
        e.target === document.body &&
        !document.querySelector(".floorEditor") &&
        !useGame.getState().panel &&
        !briefing(useGame.getState().g)
      ) {
        e.preventDefault();
        setSpeed(useGame.getState().speed ? 0 : 1);
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, []);
  useEffect(() => {
    if (!p && g.card < 0) return;
    const dialog = document.querySelector<HTMLElement>(
      ".decision section, .shade section, .hall:not(.live)",
    );
    if (!dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    function controls() {
      return [
        ...dialog!.querySelectorAll<HTMLElement>(
          "button:not([disabled]),input,select,summary",
        ),
      ].filter((x) => x.offsetWidth > 0);
    }
    controls()[0]?.focus({ preventScroll: true });
    function trap(e: KeyboardEvent) {
      if (e.key !== "Tab") return;
      const a = controls();
      if (!a.length) return;
      if (e.shiftKey && document.activeElement === a[0]) {
        e.preventDefault();
        a.at(-1)?.focus();
      } else if (!e.shiftKey && document.activeElement === a.at(-1)) {
        e.preventDefault();
        a[0].focus();
      }
    }
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      previous?.focus({ preventScroll: true });
    };
  }, [p, g.card]);
  useEffect(() => {
    if (!g.sound) return;
    document.addEventListener("click", sound);
    return () => document.removeEventListener("click", sound);
  }, [g.sound]);
  if (!ready) return null;
  return (
    <main
      style={
        {
          "--brand": g.brand[0],
          "--accent": g.brand[1],
          "--on": ink(g.brand[0]),
        } as React.CSSProperties
      }
    >
      {(home || (g.phase === "plan" && !design) || g.phase === "post") && (
        <World g={g} home={home} />
      )}
      {home ? (
        <div className="hero">
          <div className="intro">
            <span className="eyebrow">
              <svg
                width="34"
                height="28"
                viewBox="0 0 34 28"
                aria-hidden="true"
              >
                <path
                  fill="currentColor"
                  d="M0 7 17 0l17 7-17 7ZM0 11l17 7 17-7v6l-17 7-17-7Z"
                />
              </svg>
              Exhibition tycoon
            </span>
            <h1>
              Show <span>Floor</span>
            </h1>
            <p>
              You’re the Event Director.
              <br />
              Take a show from first pitch to final handover.
            </p>
            <button className="primary" onClick={() => ui({ home: false })}>
              Play free <ArrowRight />
            </button>
            <button
              onClick={() => {
                update(sign);
                setDesign(true);
                ui({ home: false, speed: 0 });
              }}
            >
              Quick build
            </button>
            <button onClick={() => panel("Files")}>
              <FolderOpen size={18} /> Files
            </button>
          </div>
        </div>
      ) : g.phase === "setup" ? (
        <Setup g={g} />
      ) : ["results", "lost"].includes(g.phase) ? (
        <Results g={g} />
      ) : g.phase !== "plan" ? (
        <ShowDay g={g} />
      ) : design ? (
        <Builder
          g={g}
          office={() => setDesign(false)}
          advance={() => advance()}
          pending={pending}
        />
      ) : (
        <>
          <header>
            <button onClick={() => panel("Inbox")}>
              <Mark logo={g.logo} size={38} />
              <span>
                {g.name}
                <small>
                  {venues[g.venue].city} · {g.year}
                </small>
              </span>
            </button>
            <button onClick={() => panel("Finance")}>
              {g.mode === 2 ? "Unlimited" : gb(g.cash)}
              <small>Cash</small>
            </button>
            <button className="week" onClick={() => panel("Inbox")}>
              Week {g.week}
              <progress value={g.clock} max={review.seconds} />
            </button>
            <div className="row">
              {[Pause, Play, FastForward]
                .slice(0, can("fast") ? 3 : 2)
                .map((Icon, i) => (
                  <button
                    key={i}
                    aria-label={["Pause", "Play", "Fast"][i]}
                    className={speed === [0, 1, review.fast][i] ? "active" : ""}
                    title={
                      ["Pause", "40 seconds per week", "Four times faster"][i]
                    }
                    onClick={() =>
                      pending
                        ? panel("Director’s desk")
                        : setSpeed([0, 1, review.fast][i])
                    }
                  >
                    <Icon size={16} />
                    {i === 2 && "4×"}
                  </button>
                ))}
            </div>
            <button aria-label="Files" onClick={() => panel("Files")}>
              <FolderOpen size={20} />
            </button>
          </header>
          <div className="roster">
            <small className="crewLabel">
              Office · {g.team.filter((s) => !s.off && !s.wait).length} on duty
            </small>
            <button
              aria-label="Your character"
              onClick={() => ui({ panel: "Event Director", selected: -2 })}
            >
              <Mark logo={g.companyLogo} size={32} />
              <span>
                You<small>Event Director</small>
              </span>
            </button>
            {g.team.map((s) => (
              <button
                data-away={s.off || !!s.wait}
                aria-label={staffName(s) + " · " + moodName(s)}
                key={s.id}
                onClick={() => ui({ panel: "Person", selected: s.id })}
              >
                <Portrait id={s.id} look={s.look} />
                <span>
                  {staffName(s).split(" ")[0]}
                  <small>{moodName(s)}</small>
                </span>
              </button>
            ))}
          </div>
          <Pat g={g} />
          <button className="goals" onClick={() => panel("Inbox")}>
            <small>
              Week · {g.stands.length ? "Keep morale above 60" : "Sign a stand"}
            </small>
            <small>Show · Fill {area(g, capacity(g.gross))}</small>
            <small>Career · Reach 48 reputation</small>
          </button>
          {g.clock >= 11 && g.clock < 21 && g.team.length > 0 && (
            <button
              className="thought"
              onClick={() =>
                ui({
                  selected: g.team[g.week % g.team.length].id,
                  panel: "Person",
                })
              }
            >
              {staffName(g.team[g.week % g.team.length]).split(" ")[0]} ·{" "}
              {g.team[g.week % g.team.length].note}
            </button>
          )}
          <div className="inbox row">
            <button
              className={pending ? "primary" : ""}
              onClick={() => panel("Director’s desk")}
            >
              {pending ? "Decision needed" : "Your decisions"}
            </button>
            <button onClick={() => panel("Inbox")}>
              <Mail size={19} />
              Inbox
            </button>
          </div>
          <nav>
            <button
              className="buildShow"
              onClick={() => {
                setDesign(true);
                if (!pending && !speed) setSpeed(1);
              }}
            >
              <LayoutGrid size={16} />
              Build show
            </button>
            <button onClick={() => panel("Office")}>Furnish</button>
            <button onClick={() => panel("Team")}>
              <Users />
              Team
            </button>
            <button onClick={() => panel("Finance")}>
              <Landmark />
              Finance
            </button>
            <button className="soldArea" onClick={() => panel("Inbox")}>
              {area(g, sold(g))} / {area(g, capacity(g.gross))}
            </button>
            {pending ? (
              <button
                className="primary"
                onClick={() => panel("Director’s desk")}
              >
                Make a decision <ArrowRight />
              </button>
            ) : (
              can("skip") && (
                <>
                  <button onClick={() => advance(true)}>
                    <ChevronsRight />
                    Run to next decision
                  </button>
                  <button className="primary" onClick={() => advance()}>
                    Next week
                    <ArrowRight />
                  </button>
                </>
              )
            )}
          </nav>
        </>
      )}
      {p && (
        <div
          className={
            p === "Director’s desk" ? "centre shade deskShade" : "centre shade"
          }
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) panel("");
          }}
        >
          <section role="dialog" aria-label={p} className="paper">
            <div className="split">
              <h2>{p}</h2>
              <button aria-label="Close" onClick={() => panel("")}>
                <X />
              </button>
            </div>
            {p === "Director’s desk" ? (
              <DirectorDesk g={g} />
            ) : p === "Visitor" ? (
              <Visitor id={selected} g={g} />
            ) : p === "Shift rota" ? (
              <Rota g={g} />
            ) : p === "Files" ? (
              <Files g={g} />
            ) : p === "Finance" ? (
              <Finance g={g} edit={edit} />
            ) : p === "Candidate" ? (
              <>
                <Preview a={avatar(selected)} dep={selected % 4} />
                <h3>{names[selected]}</h3>
              </>
            ) : p === "Person" ? (
              <>
                <Preview
                  a={
                    g.team.find((s) => s.id === selected)?.look.length
                      ? g.team.find((s) => s.id === selected)!.look
                      : avatar(selected)
                  }
                  dep={g.team.find((s) => s.id === selected)?.dep}
                />
                <Person g={g} id={selected} />
              </>
            ) : p === "Event Director" ? (
              <Characters g={g} />
            ) : p === "Create colleague" && can("customStaff") ? (
              <Characters staff g={g} />
            ) : p === "Office" ? (
              <Furnish g={g} />
            ) : p === "Team" ? (
              <Team g={g} />
            ) : (
              <>
                {g.cash < 0 && !g.loan && (
                  <button
                    onClick={() =>
                      update((a) => {
                        a.cash += rules.loan;
                        a.loan = true;
                      })
                    }
                  >
                    Borrow £100,000 · repay £125,000 at close
                  </button>
                )}
                <p>{lead(g)}</p>
                <Explainer g={g} />
                {g.feed.map((s, i) => (
                  <p className="line" key={i}>
                    {s}
                  </p>
                ))}
                {g.phase === "plan" && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          "Cancel the show? All venue payments are lost and stand deposits returned.",
                        )
                      ) {
                        update((a) => {
                          money(
                            a,
                            -a.stands.reduce(
                              (v, s) => v + s.value * (s.paid ? 1 : 0.25),
                              0,
                            ),
                          );
                          a.phase = "lost";
                          a.red = 0;
                        });
                        panel("");
                      }
                    }}
                  >
                    Cancel show · lose {gb(g.paidHire)} in hire
                  </button>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {notice && !design && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
