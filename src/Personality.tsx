import React, { useState } from "react";
import {
  type Profile,
  type WorkStyle,
  allocate,
  traits,
  styles,
  aptitude,
  skillFor,
  riskLabel,
  pressureRate,
  maxTrait,
} from "./engine/personality";
import { onWebsite } from "./players";
import { Community } from "./Community";
import { gb } from "./Setup";
import { can } from "./data/entitlements";
import {
  type Staff,
  type Game,
  staffName,
  candidate,
  starterTeam,
  directorLook,
  payroll,
} from "./engine/game";
import { departments, roles, traits as specialities } from "./data/config";
import { avatar } from "./models";
import { Portrait } from "./Portrait";
import { edit, ui } from "./store";
import { Preview, webgl } from "./World";

function Pin({ locked }: { locked: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d={locked ? "M8 10V7a4 4 0 018 0v3" : "M8 10V7a4 4 0 018 0"} />
      <path d="M12 15v2" />
    </svg>
  );
}

const delta = (v: number) =>
  v > 0 ? "+" + v : v < 0 ? "−" + Math.abs(v) : "0";
export function Summary({
  person,
  staff,
}: {
  person: WorkStyle;
  staff?: Staff;
}) {
  const p = person.profile;
  const rate = pressureRate(p);
  return (
    <div className="styleResult" data-risk={riskLabel(p)}>
      <div className="impact" aria-live="polite">
        {staff ? (
          <b>
            {departments[staff.dep]} skill {skillFor(staff)}{" "}
            <span>({delta(skillFor(staff) - staff.skill)})</span>
          </b>
        ) : (
          departments.slice(0, 3).map((name, i) => (
            <b key={name}>
              {name} <span>{delta(aptitude(p, i))}%</span>
            </b>
          ))
        )}
        <strong>HR risk · {riskLabel(p)}</strong>
      </div>
      <small>
        {rate
          ? "Pressure rises by " +
            rate +
            " each working week. At 100, HR investigates a complaint."
          : p[3] >= 25
            ? "Good listener. Lifts morale and builds trust."
            : p[4] >= 25
              ? "Stays calm and keeps more energy during a tough week."
              : "Overtime can still build pressure. Empathy and composure help."}
      </small>
    </div>
  );
}
export function ProfileEditor({
  person,
  staff,
  change,
}: {
  person: WorkStyle;
  staff?: Staff;
  change: (p: Profile) => void;
}) {
  const [pins, pin] = useState<number[]>([]);
  const p = person.profile;
  return (
    <div className="styleEditor">
      <div className="pointTitle">
        <h3>{staff ? "Working style" : "Leadership style"}</h3>
        <b>{p.reduce((a, b) => a + b, 0)} / 100 pts</b>
      </div>
      <div className="stylePresets">
        {Object.entries(styles).map(([label, a]) => (
          <button
            key={label}
            aria-pressed={p.every((v, i) => a[i] === v)}
            onClick={() => {
              pin([]);
              change([...a]);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="traitHint">
        Drag to share points. Lock a score to keep it fixed.
      </p>
      {traits.map(([label, hint], i) => {
        const locked = pins.includes(i);
        const min = allocate(p, i, 0, pins)[i],
          max = allocate(p, i, maxTrait, pins)[i];
        return (
          <div key={label} className="traitLine">
            <div>
              <b>{label}</b>
              <small>{hint}</small>
            </div>
            <input
              type="range"
              min={0}
              max={maxTrait}
              step={1}
              value={p[i]}
              disabled={locked || min === max}
              aria-label={label}
              aria-valuetext={p[i] + " points"}
              onChange={(e) => change(allocate(p, i, +e.target.value, pins))}
            />
            <b>{p[i]}</b>
            <button
              aria-label={(locked ? "Unlock " : "Lock ") + label}
              aria-pressed={locked}
              disabled={!locked && pins.length >= 3}
              onClick={() =>
                pin(locked ? pins.filter((n) => n !== i) : [...pins, i])
              }
            >
              <Pin locked={locked} />
            </button>
          </div>
        );
      })}
      <Summary person={person} staff={staff} />
    </div>
  );
}
export function ProfileReadout({
  person,
  staff,
}: {
  person: WorkStyle;
  staff?: Staff;
}) {
  return (
    <details
      className="profileReadout"
      open={person.pressure >= 75 || person.warned}
    >
      <summary>
        {staff ? "Working style" : "Leadership style"} · Pressure{" "}
        {person.pressure}/100{person.warned ? " · Written warning" : ""}
      </summary>
      {traits.map(([label], i) => (
        <div key={label}>
          <b>{label}</b>
          <progress value={person.profile[i]} max={40} />
          {person.profile[i]}
        </div>
      ))}
      <Summary person={person} staff={staff} />
      {person.warned && (
        <p>Another confirmed incident can lead to dismissal.</p>
      )}
    </details>
  );
}

const looks = [directorLook, ...[1, 2, 3, 4, 6].map(avatar)];
export function AvatarStart({ g }: { g: Game }) {
  return (
    <>
      <div className="avatarChoices" role="group" aria-label="Choose a look">
        {looks.map((a, i) => (
          <button
            key={i}
            aria-label={"Avatar " + (i + 1)}
            aria-pressed={a.slice(0, 9).every((v, j) => v === g.avatar[j])}
            onClick={() =>
              edit({ avatar: [...a.slice(0, 9), ...g.avatar.slice(9)] })
            }
          >
            <Portrait id={i} look={a} />
          </button>
        ))}
      </div>
      <div className="startName">
        <input
          aria-label="Your name"
          placeholder="Your name"
          maxLength={35}
          value={g.player}
          onChange={(e) => edit({ player: e.target.value })}
        />
        <button onClick={() => ui({ panel: "Event Director" })}>
          {g.face && <Portrait id={-2} look={g.avatar} photo={g.face} />}
          {g.face ? "Edit face & character" : "Customise character"}
        </button>
      </div>
      <ProfileEditor
        person={g.director}
        change={(profile) => edit({ director: { ...g.director, profile } })}
      />
    </>
  );
}
export function DirectorPass({ g }: { g: Game }) {
  return (
    <div className="passHolder">
      <div className="lanyard" />
      <div className="photoPass">
        <div className="passTop">
          Show Floor <span>ACCESS ALL AREAS</span>
        </div>
        <div className="passPicture">
          {webgl ? (
            <Preview a={g.avatar} photo={g.face} />
          ) : (
            <Portrait id={-2} look={g.avatar} photo={g.face} />
          )}
        </div>
        <h2>{g.player.trim() || "Your name"}</h2>
        <p>Event Director</p>
        <div className="barcode" />
        <small>
          {g.season} {g.year} · 001
        </small>
      </div>
    </div>
  );
}
export function shortlist(g: Game, dep: number) {
  const pool = [
    ...starterTeam(),
    ...Array.from({ length: 23 }, (_, i) =>
      candidate(7 + 4 * i + dep, dep, undefined, i % roles[dep].length),
    ),
  ];
  return pool.filter(
    (s) =>
      s.dep === dep &&
      !g.team.some((x) => x.id === s.id) &&
      !g.dismissed.includes(s.id),
  );
}
export function TeamPicker({ g }: { g: Game }) {
  const [dep, select] = useState(0);
  const [open, inspect] = useState(-1);
  const [bench, remember] = useState<Staff[]>([]);
  const picked = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (open !== -1) picked.current?.scrollIntoView({ block: "nearest" });
  }, [open]);
  const hired = g.team.filter((s) => s.dep === dep);
  const count = (d: number) => g.team.filter((s) => s.dep === d).length;
  const missing = departments.slice(0, 3).filter((_, i) => count(i) === 0);
  const others = [
    ...bench.filter((s) => s.dep === dep && !g.team.some((x) => x.id === s.id)),
    ...shortlist(g, dep).filter((s) => !bench.some((b) => b.id === s.id)),
  ].slice(0, 5);
  function toggle(s: Staff, inTeam: boolean) {
    if (inTeam) {
      remember([s, ...bench.filter((x) => x.id !== s.id)]);
      edit({ team: g.team.filter((x) => x.id !== s.id) });
      inspect(-1);
    } else {
      remember(bench.filter((x) => x.id !== s.id));
      edit({ team: [...g.team, s] });
      inspect(s.id);
    }
  }
  function row(s: Staff, inTeam: boolean) {
    const name = staffName(s);
    return (
      <div
        key={s.id}
        className="pickRow"
        ref={inTeam && open === s.id ? picked : undefined}
        data-picked={inTeam}
      >
        <div className="pickLine">
          <Portrait id={s.id} look={s.look} photo={s.face} />
          <div>
            <b>{name}</b>
            <small>
              {s.communityTitle || roles[s.dep][s.role]} · {gb(s.pay)}/yr ·{" "}
              {gb(s.pay / 52)}/wk
            </small>
            <small className="roleRating">
              Skill {skillFor(s)} · {specialities[s.traits[0]]} ·{" "}
              {riskLabel(s.profile)} HR risk
            </small>
          </div>
          <div className="pickControls">
            {inTeam && (
              <button
                aria-expanded={open === s.id}
                aria-label={"Traits for " + name}
                onClick={() => inspect(open === s.id ? -1 : s.id)}
              >
                {open === s.id ? "Done" : "Traits"}
              </button>
            )}
            <button
              aria-label={(inTeam ? "Remove " : "Hire ") + name}
              onClick={() => toggle(s, inTeam)}
            >
              {inTeam ? "Remove" : "+ Hire"}
            </button>
          </div>
        </div>
        {inTeam && open === s.id && (
          <ProfileEditor
            key={s.id}
            staff={s}
            person={s}
            change={(profile) =>
              edit({
                team: g.team.map((x) =>
                  x.id === s.id ? { ...x, profile } : x,
                ),
              })
            }
          />
        )}
      </div>
    );
  }
  return (
    <div className="pickTeam">
      <div className="pickTotal">
        <b>{g.team.length} selected</b>
        <strong>{gb(payroll(g))}/wk incl. you</strong>
      </div>
      <div className="departments">
        {departments.slice(0, 3).map((label, i) => (
          <button
            key={label}
            aria-pressed={dep === i}
            onClick={() => {
              select(i);
              inspect(-1);
            }}
          >
            {label} <span>{count(i)}</span>
          </button>
        ))}
      </div>
      {missing.length > 0 && (
        <p className="unfilled" role="status">
          No cover in {missing.join(" or ")}.{" "}
          {count(0) === 0
            ? "Sales needs someone to sell stands."
            : "Add people below or hire later in the office."}
        </p>
      )}
      <div className="rosterHeading">
        Your {departments[dep].toLowerCase()} team
      </div>
      {hired.map((s) => row(s, true))}
      {onWebsite && (
        <Community
          g={g}
          onHire={(s) => {
            select(s.dep);
            inspect(s.id);
          }}
        />
      )}
      <div className="rosterHeading">Available for hire</div>
      {others.map((s) => row(s, false))}
      {can("customStaff") && (
        <button
          className="primary"
          onClick={() => ui({ panel: "Create colleague" })}
        >
          Create a team member
        </button>
      )}
    </div>
  );
}
