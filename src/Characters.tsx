import { can } from "./data/entitlements";
import React, { useState } from "react";
import { avatarFields } from "./StaffUI";
import { Preview } from "./World";
import { avatar } from "./models";
import { candidate, type Game } from "./engine/game";
import { salary } from "./engine/formulas";
import { traits, roles, departments } from "./data/config";
import { pro, panel, update, edit } from "./store";
import { gb } from "./Setup";
const notes = [
  "Strong at selling, but promises stretch the floor team.",
  "Softens trouble on site when available.",
  "Keeps the profit estimate grounded.",
  "Introductions help convert exhibitors.",
  "Great phone presence, less time for admin.",
  "Recovers energy faster between shifts.",
  "Takes extra heart from recognition.",
  "Forms friendships more quickly.",
];
export function Characters({ g, staff = false }: { g: Game; staff?: boolean }) {
  const [a, set] = useState(staff ? avatar(g.team.length) : g.avatar);
  const [name, N] = useState(staff ? "" : g.player),
    [bio, B] = useState(staff ? "" : g.bio),
    [pronouns, P] = useState(staff ? "" : g.pronouns);
  const [d, D] = useState(0),
    [role, R] = useState(0),
    [skill, S] = useState(60);
  const [first, second] = [a[9], a[10]];
  function add() {
    if (
      !can(staff ? "customStaff" : "organiser") ||
      !name.trim() ||
      first === second
    )
      return;
    if (staff) {
      const id = Math.max(99, ...g.team.map((s) => s.id)) + 1;
      const s = {
        ...candidate(id, d, skill),
        role,
        customName: name.trim(),
        bio,
        pronouns,
        look: a,
        traits: [first, second],
        wait: g.phase === "setup" ? 0 : 3,
      };
      update((state) => state.team.push(s));
      panel(g.phase === "setup" ? "" : "Team");
    } else {
      edit({ player: name.trim(), bio, pronouns, avatar: a });
      panel("");
    }
  }
  if (!can(staff ? "customStaff" : "organiser"))
    return (
      <>
        <Preview a={g.avatar} />
        <p>Choose your organiser.</p>
        <div className="row">
          {["Alex", "Sam", "Jo", "Rae", "Lee", "Robin"].map((n, i) => (
            <button
              key={n}
              onClick={() => {
                edit({ avatar: avatar(i + 1) });
                panel("");
              }}
            >
              {n}
            </button>
          ))}
        </div>
      </>
    );
  return (
    <div className="creator">
      <div className="preview">
        <Preview a={a} dep={staff ? d : -1} />
        <small>
          {name || "New colleague"} · {traits[first]} & {traits[second]}
        </small>
      </div>
      <div className="row">
        <label>
          Name
          <input
            maxLength={35}
            value={name}
            onChange={(e) => N(e.target.value)}
          />
        </label>
        <label>
          Pronouns (optional)
          <input
            maxLength={25}
            value={pronouns}
            onChange={(e) => P(e.target.value)}
          />
        </label>
      </div>
      <label>
        Backstory
        <input
          maxLength={180}
          value={bio}
          placeholder="How did they get into events?"
          onChange={(e) => B(e.target.value)}
        />
      </label>
      {staff && (
        <>
          <div className="row">
            <label>
              Department
              <select
                aria-label="Department"
                value={d}
                onChange={(e) => {
                  D(+e.target.value);
                  R(0);
                }}
              >
                {departments.slice(0, g.edition > 1 ? 4 : 3).map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Role
              <select value={role} onChange={(e) => R(+e.target.value)}>
                {roles[d].map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Skill {skill} · {gb(salary(skill, d === 2))} per year
            <input
              style={{ width: "100%" }}
              type="range"
              min={20}
              max={95}
              value={skill}
              onChange={(e) => S(+e.target.value)}
            />
          </label>
          <p>
            {g.phase === "setup"
              ? "Ready on signing."
              : "Three weeks’ notice before joining."}{" "}
            Operations wears hi-vis on duty.
          </p>
        </>
      )}
      <div className="fields">
        {avatarFields.map(({ label, index, values }) => (
          <label key={index}>
            {label}
            <select
              aria-label={label}
              value={a[index]}
              onChange={(e) =>
                set(a.map((v, i) => (i === index ? +e.target.value : v)))
              }
            >
              {values.map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {first === second ? (
        <p role="alert">Choose two different traits.</p>
      ) : (
        <p>
          {notes[first]} {notes[second]}
        </p>
      )}
      <button
        className="primary"
        disabled={!name.trim() || first === second}
        onClick={add}
      >
        {staff ? "Create & hire" : "Save character"}
      </button>
    </div>
  );
}
