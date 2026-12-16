import "./portraits.css";
import { Executive } from "./Executive";
import React, { useState } from "react";
import sales from "../../docs/ShowFloor/sales.png";
import operations from "../../docs/ShowFloor/operations.png";
import marketing from "../../docs/ShowFloor/marketing.png";
import content from "../../docs/ShowFloor/content.png";
import julie from "../../docs/ShowFloor/decision.png";
import { request, onWebsite } from "../players";
import {
  departments,
  dept,
  traits,
  skills,
  transfer,
  type Person,
} from "./simulation";
const art = [sales, operations, marketing, content];
export function Portrait({ person: p }: { person?: Person }) {
  return (
    <div className="sfportrait">
      <Artwork person={p} />
      <span>
        {p ? (p.id === -1 ? "CEO" : departments[dept(p)]) : "Event Director"}
      </span>
    </div>
  );
}
function Artwork({ person: p }: { person?: Person }) {
  if (!p)
    return (
      <div
        className="sfphoto director"
        role="img"
        aria-label="Julie Bennett"
        style={{ backgroundImage: "url(" + julie + ")" }}
      />
    );
  if (
    p.community &&
    !p.custom &&
    onWebsite &&
    Number.isSafeInteger(p.community)
  )
    return (
      <img
        className="sfphoto"
        alt={p.name}
        src={"/api/characters/" + p.community + "/face"}
      />
    );
  if (p.face) return <img className="sfphoto" alt={p.name} src={p.face} />;
  if (p.id !== -1 && !p.custom)
    return (
      <div
        className="sfphoto"
        role="img"
        aria-label={p.name}
        style={{
          backgroundImage: "url(" + art[dept(p)] + ")",
          backgroundPosition:
            (p.id % 3) * 50 + "% " + (p.id % 6 < 3 ? 0 : 87) + "%",
        }}
      />
    );
  return <Executive person={p} />;
}
const fields = [
  ["Sex", "Male", "Female", "Non-binary"],
  ["Skin colour", "Porcelain", "Peach", "Golden", "Bronze", "Chestnut", "Deep"],
  ["Hair style", "Short", "Long", "Curls", "Bun", "Bald"],
  ["Hair colour", "Dark", "Auburn", "Gold", "Silver", "Black"],
  ["Jacket", "Teal", "Plum", "Ivory", "Navy", "Coral"],
  ["Glasses", "None", "Reading", "Sun"],
  ["Facial hair", "None", "Beard", "Moustache"],
  ["Eyes", "Brown", "Green", "Blue"],
  ["Shirt", "Cream", "Pink", "Black"],
  ["Pass", "Teal", "Pink"],
];
export function Profile({
  person: p,
  apply,
  points = true,
  photo = false,
}: {
  person: Person;
  apply: (a: Person) => void;
  points?: boolean;
  photo?: boolean;
}) {
  const [locks, set] = useState<number[]>([]),
    [input, choose] = useState(""),
    [styled, show] = useState(""),
    [status, report] = useState(""),
    [consent, agree] = useState(false),
    [busy, wait] = useState(false);
  const change = (patch: Partial<Person>) => apply({ ...p, ...patch });
  return (
    <div className="profileedit">
      <label>
        Your name
        <input
          value={p.name}
          maxLength={36}
          onChange={(e) => change({ name: e.target.value })}
        />
      </label>
      <div className="attributes">
        {fields.slice(0, 3).map(([title, ...values], i) => (
          <label key={title}>
            {title}
            <select
              value={p.look[i]}
              onChange={(e) =>
                change({
                  look: p.look.map((v, n) => (n === i ? +e.target.value : v)),
                  custom: true,
                  face: "",
                })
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
      <details>
        <summary>More appearance options</summary>
        <div className="attributes">
          {fields.map(([title, ...values], i) =>
            i < 3 ? null : (
              <label key={title}>
                {title}
                <select
                  value={p.look[i]}
                  onChange={(e) =>
                    change({
                      look: p.look.map((v, n) =>
                        n === i ? +e.target.value : v,
                      ),
                      custom: true,
                      face: "",
                    })
                  }
                >
                  {values.map((v, i) => (
                    <option key={v} value={i}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            ),
          )}
        </div>
      </details>
      {p.id >= 0 && (
        <button onClick={() => change({ custom: !p.custom, face: "" })}>
          {p.custom ? "Original portrait" : "Use my design"}
        </button>
      )}
      {p.face && (
        <button onClick={() => change({ face: "" })}>
          Remove illustration
        </button>
      )}
      <details>
        <summary>
          Studio · Style my photo · {photo ? "Unlocked" : "£6.99"}
        </summary>
        <p>
          A separate one-time unlock. Use a front-facing upper-body photo of one
          adult. Your game stores only the illustration you accept.
        </p>
        {!photo ? (
          <a className="sfbtn" href={onWebsite ? "/#studio" : undefined}>
            {onWebsite ? "See Studio →" : "Available on the Show Floor website"}
          </a>
        ) : (
          <>
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg"
              onChange={(e) => {
                const f = e.target.files?.[0];
                choose("");
                show("");
                agree(false);
                if (!f) return;
                if (f.size > 5242880) {
                  report("Maximum file size is 5 MB.");
                  return;
                }
                let reader = new FileReader();
                reader.onload = () => choose(String(reader.result));
                reader.readAsDataURL(f);
              }}
            />
            {input && (
              <>
                <div className="photoPair">
                  <img src={input} alt="Original" />
                  {styled && <img src={styled} alt="Illustrated preview" />}
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => agree(e.target.checked)}
                  />{" "}
                  I have permission to send this portrait for private styling.
                  The server discards the original after processing.
                </label>
                <button
                  disabled={!consent || busy}
                  onClick={async () => {
                    wait(true);
                    report("Styling…");
                    try {
                      const r = await request<{ image: string }>("style", {
                        image: input,
                        consent,
                      });
                      show(r.image);
                      report("");
                    } catch (e) {
                      report((e as Error).message);
                    } finally {
                      wait(false);
                    }
                  }}
                >
                  Create preview
                </button>
                {styled && (
                  <button
                    onClick={() => {
                      change({ face: styled, community: 0 });
                      choose("");
                      show("");
                    }}
                  >
                    Use illustration
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => {
                    choose("");
                    show("");
                    report("");
                  }}
                >
                  Discard
                </button>
              </>
            )}
            {status}
          </>
        )}
      </details>
      {points && (
        <details>
          <summary>100 points · shared across five traits</summary>
          <small>
            Raising one trait lowers another. Lock the ones you want to keep.
          </small>
          {(p.id < 0 ? traits : skills).map((name, i) => (
            <div className="point" key={i}>
              <label>{name}</label>
              <input
                type="range"
                aria-label={name}
                value={p.profile[i]}
                min="5"
                max="40"
                disabled={locks.includes(i)}
                onChange={(e) =>
                  change({
                    profile: transfer(p.profile, i, +e.target.value, locks),
                  })
                }
              />
              <strong>{p.profile[i]}</strong>
              <button
                aria-pressed={locks.includes(i)}
                onClick={() =>
                  set(
                    locks.includes(i)
                      ? locks.filter((v) => v !== i)
                      : [...locks, i],
                  )
                }
              >
                {locks.includes(i) ? "Unlock" : "Lock"}
              </button>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
