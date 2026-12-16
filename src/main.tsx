import { onWebsite } from "./players";
import { Suppliers } from "./Suppliers";
import { Crew } from "./Crew";
import { Launch } from "./Launch";
import { ShowOffice, MoreTools } from "./ShowOffice";
import { TitleScreen } from "./TitleScreen";
import { Goal, Career } from "./Career";
import { seasonName } from "./engine/calendar";
import { Builder } from "./Builder";

import { Visitor } from "./Crowd";
import { ShowDay, Rota } from "./ShowDay";
import { DirectorDesk } from "./Director";
import { briefing } from "./engine/director";
import { can, saveSlots, review } from "./data/entitlements";
import { week, lead, playTime } from "./engine/planning";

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
import { title, rules, roles } from "./data/config";
import { venues } from "./data/venues";
import { shortlist } from "./Personality";
import { capacity } from "./engine/formulas";
import {
  type Game,
  sign,
  closeEarly,
  sold,
  report,
  encode,
  decode,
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
import "./identity.css";
import "./personality.css";
import "./show-office.css";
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
      {g.phase === "plan" && (
        <button
          className="primary"
          onClick={() => {
            edit({ simple: !g.simple });
            ui({ panel: "", speed: 0 });
          }}
        >
          {g.simple ? "Switch to detailed game" : "Switch to simple game"}
        </button>
      )}
      <h3>{editions[edition].name} edition</h3>
      {onWebsite && (
        <a href="/#account" className="playerLink">
          Player account and submissions →
        </a>
      )}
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
                seasonName(slots[j]!) +
                  " · " +
                  slots[j]?.phase +
                  (slots[j]?.phase === "plan"
                    ? " · " + slots[j]?.week + " weeks left"
                    : "")}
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
                    (loaded.team.some(
                      (s) =>
                        s.customName && !(s.id >= 1000000 && s.communityTitle),
                    ) ||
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
                      (loaded.edition === 1 && loaded.opening > rules.cash) ||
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
  const applicant =
    p === "Candidate"
      ? roles.flatMap((_, i) => shortlist(g, i)).find((s) => s.id === selected)
      : undefined;
  const pending = !!briefing(g);
  const [design, setDesign] = useState(false);
  useEffect(() => {
    if (g.phase !== "plan" || g.replacement) setDesign(false);
  }, [g.phase, g.replacement]);
  useEffect(() => {
    if (pending && ready && !home) {
      if (g.simple) {
        setDesign(false);
        ui({ speed: 0, notice: "" });
      } else ui({ speed: 0, notice: "", panel: "Director’s desk" });
    }
  }, [pending, g.phase, g.day, g.period, g.week, ready, home, g.simple]);

  useEffect(() => {
    if (
      p ||
      pending ||
      g.replacement ||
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
        if (
          useGame.getState().g.cash < 0 ||
          useGame.getState().g.phase !== "plan"
        )
          ui({ speed: 0 });
      } else
        update((s) => {
          playTime(s, speed);
        });
    }, 1000);
    return () => clearInterval(t);
  }, [
    p,
    speed,
    g.phase,
    home,
    g.card,
    g.incidents.length,
    pending,
    design,
    g.replacement,
  ]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") panel("");
      if (
        e.code === "Space" &&
        e.target === document.body &&
        !document.querySelector(".floorEditor") &&
        !useGame.getState().panel &&
        !useGame.getState().g.replacement &&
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
      data-season={g.season}
      style={
        {
          "--brand": g.brand[0],
          "--accent": g.brand[1],
          "--on": ink(g.brand[0]),
        } as React.CSSProperties
      }
    >
      {!home &&
        !g.simple &&
        !g.replacement &&
        ((g.phase === "plan" && !design) || g.phase === "post") && (
          <World g={g} home={home} />
        )}
      {home ? (
        <TitleScreen
          g={g}
          quick={() => {
            update((s) => {
              s.simple = false;
              sign(s);
            });
            setDesign(true);
            ui({ home: false, speed: 0 });
          }}
        />
      ) : g.phase === "setup" && g.simple && !g.replacement ? (
        <Launch g={g} />
      ) : g.phase === "setup" || g.replacement ? (
        <Setup g={g} />
      ) : ["results", "lost"].includes(g.phase) ? (
        <Results g={g} />
      ) : g.simple && !(design && g.phase === "plan") ? (
        <ShowOffice
          g={g}
          build={() => {
            setDesign(true);
            if (!pending && !speed) setSpeed(1);
          }}
        />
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
            <button
              onClick={() => panel("Career")}
              title="Career and season history"
            >
              <Mark logo={g.logo} size={38} />
              <span>
                {g.name}
                <small>{seasonName(g)}</small>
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
              <Portrait id={-2} look={g.avatar} photo={g.face} />
              <span>
                You
                <small>
                  {g.director.pressure >= 60
                    ? "Pressure " + g.director.pressure
                    : g.director.warned
                      ? "HR warning"
                      : "Event Director"}
                </small>
              </span>
            </button>
            {g.team.map((s) => (
              <button
                data-away={s.off || !!s.wait}
                aria-label={staffName(s) + " · " + moodName(s)}
                key={s.id}
                onClick={() => ui({ panel: "Person", selected: s.id })}
              >
                <Portrait id={s.id} look={s.look} photo={s.face} />
                <span>
                  {staffName(s).split(" ")[0]}
                  <small>
                    {!s.off && s.pressure >= 60
                      ? "Pressure " + s.pressure
                      : s.warned && !s.off
                        ? "HR warning"
                        : moodName(s)}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <Pat g={g} />
          <Goal g={g} />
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
            {p === "Compare quotes" ? (
              <Suppliers g={g} />
            ) : p === "Crew" ? (
              <Crew g={g} />
            ) : p === "More" ? (
              <MoreTools g={g} />
            ) : p === "Career" ? (
              <Career g={g} />
            ) : p === "Director’s desk" ? (
              <DirectorDesk g={g} />
            ) : p === "Visitor" ? (
              <Visitor id={selected} g={g} />
            ) : p === "Shift rota" ? (
              <Rota g={g} />
            ) : p === "Files" ? (
              <Files g={g} />
            ) : p === "Finance" ? (
              <Finance g={g} edit={edit} />
            ) : p === "Candidate" && applicant ? (
              <>
                <Preview a={avatar(selected)} dep={applicant.dep} />
                <h3>{staffName(applicant)}</h3>
                <p>
                  {roles[applicant.dep][applicant.role]} · {gb(applicant.pay)}
                  /yr · {gb(applicant.pay / 52)}/wk
                </p>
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
                  photo={g.team.find((s) => s.id === selected)?.face}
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
                          "Cancel this edition? Venue fees are forfeited, exhibitors get refunds and any loan is repaid with interest. Your career continues.",
                        )
                      ) {
                        update(closeEarly);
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
import { Sunset } from "./sunset/Sunset";
function Root() {
  const [legacy, open] = useState(false);
  return legacy ? <App /> : <Sunset legacy={() => open(true)} />;
}
createRoot(document.getElementById("root")!).render(<Root />);
