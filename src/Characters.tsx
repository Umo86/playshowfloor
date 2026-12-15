import { PersonalFace } from "./FaceEditor";
import { ProfileReadout } from "./Personality";
import { can } from "./data/entitlements";
import React, { useState } from "react";
import { avatarFields } from "./StaffUI";
import { Preview } from "./World";
import { avatar } from "./models";
import { candidate, type Game } from "./engine/game";
import { annualPay } from "./engine/accounts";
import { Portrait } from "./Pat";
import { Dices, RotateCw } from "./Icons";
import { webgl } from "./World";
import { traits, roles, departments, hair, skin, colours } from "./data/config";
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
  const [photo, setPhoto] = useState(staff ? "" : g.face);
  const [a, set] = useState(staff ? avatar(g.team.length) : g.avatar);
  const [name, N] = useState(staff ? "" : g.player),
    [bio, B] = useState(staff ? "" : g.bio),
    [pronouns, P] = useState(staff ? "" : g.pronouns);
  const [d, D] = useState(0),
    [role, R] = useState(0),
    [skill, S] = useState(60);
  const [first, second] = [a[9], a[10]];
  const [angle, turn] = useState(0.24);
  function change(index: number, v: number) {
    set((current) => current.map((item, i) => (i === index ? v : item)));
  }
  function shuffle() {
    const random = crypto.getRandomValues(new Uint16Array(9));
    const next = [...a];
    for (const f of avatarFields)
      if (f.index < 9) next[f.index] = random[f.index] % f.values.length;
    set(next);
  }
  function fields(indices: number[]) {
    return indices.map((index) => {
      const { label, values } = avatarFields.find((f) => f.index === index)!;
      const palette: Record<number, string[]> = {
        1: skin,
        2: hair,
        5: colours,
        8: colours,
      };
      return palette[index] ? (
        <div
          key={index}
          className="swatchGroup"
          role="group"
          aria-label={label}
        >
          <b>{label}</b>
          <div>
            {values.map((v, i) => (
              <button
                key={i}
                title={v}
                aria-label={label + " · " + v}
                aria-pressed={a[index] === i}
                onClick={() => change(index, i)}
                style={{ "--paint": palette[index][i] } as React.CSSProperties}
              />
            ))}
          </div>
        </div>
      ) : (
        <label key={index}>
          {label}
          <select
            aria-label={label}
            value={a[index]}
            onChange={(e) => change(index, +e.target.value)}
          >
            {values.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
        </label>
      );
    });
  }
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
        ...candidate(id, d, skill, role),
        role,
        customName: name.trim(),
        bio,
        pronouns,
        look: a,
        face: photo,
        traits: [first, second],
        wait: g.phase === "setup" ? 0 : 3,
      };
      update((state) => state.team.push(s));
      panel(g.phase === "setup" ? "" : "Team");
    } else {
      edit({ player: name.trim(), bio, pronouns, avatar: a, face: photo });
      panel("");
    }
  }
  if (!can(staff ? "customStaff" : "organiser"))
    return (
      <>
        <Preview a={g.avatar} photo={g.face} />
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
      <div className="lookStage">
        <div className="modelFrame">
          {webgl ? (
            <Preview a={a} photo={photo} dep={staff ? d : -1} angle={angle} />
          ) : (
            <Portrait id={-2} look={a} photo={photo} />
          )}
          {webgl && (
            <button
              aria-label="Rotate avatar"
              title="Rotate avatar"
              onClick={() => turn((v) => v + Math.PI / 4)}
            >
              <RotateCw size={18} />
            </button>
          )}
        </div>
        <div className="lookName">
          <b>{name.trim() || (staff ? "New colleague" : "Director")}</b>
          <small>
            {traits[first]} · {traits[second]}
          </small>
        </div>
        <button className="shuffleLook" onClick={shuffle}>
          <Dices size={17} /> New look
        </button>
      </div>
      <div className="customLook">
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
              Skill {skill} · {gb(annualPay(d, role, skill))} per year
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
        <PersonalFace value={photo} onChange={setPhoto} />
        <div className="fields">
          {fields(
            photo ? [1, 2, 0, 11, 5, 8] : [1, 2, 3, 4, 6, 7, 0, 11, 5, 8],
          )}
        </div>
        {!staff && g.phase !== "setup" && !g.replacement && (
          <ProfileReadout person={g.director} />
        )}
        <h3>Specialities</h3>
        <div className="fields">{fields([9, 10])}</div>
        {first === second ? (
          <p role="alert">Choose two different traits.</p>
        ) : (
          <p>
            {notes[first]} {notes[second]}
          </p>
        )}
        <label>
          Backstory (optional)
          <input
            maxLength={180}
            value={bio}
            placeholder="How did you get into events?"
            onChange={(e) => B(e.target.value)}
          />
        </label>
      </div>
      <div className="lookSave">
        <button onClick={() => panel("")}>Cancel</button>
        <button
          className="primary"
          disabled={!name.trim() || first === second}
          onClick={add}
        >
          {staff ? "Create & hire" : "Save character"}
        </button>
      </div>
    </div>
  );
}
