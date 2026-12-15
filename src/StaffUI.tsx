import React from "react";
import {
  annualPay,
  deskCapacity,
  runningCosts,
  total,
} from "./engine/accounts";
import { buyFurniture, officeBenefit } from "./engine/wellbeing";
import { Check } from "./Icons";
import "./furnish.css";
import { availability, CareActions, pendingPersonnel } from "./Crew";
import { ProfileReadout } from "./Personality";
import { skillFor } from "./engine/personality";
import {
  costs,
  focus,
  furniture,
  needs,
  roles,
  skin,
  traits,
  colours,
} from "./data/config";
import { tasks, activity } from "./engine/office";
import { names, cvs } from "./data/people";
import { mood, moodName, type Game, type Staff } from "./engine/game";
import { notify, panel, update } from "./store";

const cash = (n: number) => "£" + Math.round(n).toLocaleString("en-GB");
const box: React.CSSProperties = {
  borderTop: "1px solid #ddd9ce",
  paddingTop: 10,
  marginTop: 10,
};
const quiet: React.CSSProperties = {
  color: "#635e54",
  fontSize: 12,
  lineHeight: 1.45,
};
const button: React.CSSProperties = {
  padding: "6px 9px",
  font: "inherit",
  fontSize: 12,
};
const staffLabel = (s: Staff) =>
  s.customName || names[s.id % names.length] || `Team member ${s.id + 1}`;

export function Person({ g, id }: { g: Game; id: number }) {
  const s = g.team.find((member) => member.id === id);
  if (!s)
    return (
      <section>
        <h2>Team member</h2>
        <p>This person is no longer on the team.</p>
        <button onClick={() => panel("")}>Close</button>
      </section>
    );
  const depFocus = focus[s.dep] || focus[3];
  const bondList = Object.entries(s.bonds || {})
    .map(([otherId, amount]) => ({
      other: g.team.find((x) => x.id === Number(otherId)),
      amount: Number(amount),
    }))
    .filter((x) => x.other);
  const changeStaff = (fn: (person: Staff) => void, message?: string) => {
    update((state) => {
      const person = state.team.find((member) => member.id === id);
      if (person) fn(person);
    });
    if (message) notify(message);
  };
  const relationships = bondList.length ? (
    bondList.map(({ other, amount }) => (
      <div className="split line" key={other!.id}>
        <span>
          {staffLabel(other!)} <small>{roles[other!.dep][other!.role]}</small>
        </span>
        <b>
          {amount > 25
            ? "Friend"
            : amount < -20
              ? "Rival"
              : other!.skill >= s.skill + 15
                ? "Mentor"
                : amount >= 0
                  ? "Good terms"
                  : "A bit frosty"}
        </b>
      </div>
    ))
  ) : (
    <p style={quiet}>
      No strong work ties yet. Shared deadlines have a way of changing that.
    </p>
  );
  return (
    <section style={{ maxWidth: 540, width: "100%" }}>
      <div className="split">
        <div>
          <small style={quiet}>
            {s.communityTitle || roles[s.dep]?.[s.role]} · Skill {skillFor(s)}
          </small>
          <h2 style={{ margin: "3px 0" }}>{staffLabel(s)}</h2>
          <small>
            {cash(s.pay)}/yr · {cash(s.pay / 52)}/week
          </small>
        </div>
        {g.simple ? (
          <button onClick={() => panel("Crew")}>Back to crew</button>
        ) : (
          <button onClick={() => panel("")}>Close</button>
        )}
      </div>
      <p style={quiet}>
        {s.pronouns} {s.bio || cvs[s.id % cvs.length]} ·{" "}
        {s.traits.map((t) => traits[t]).join(" / ")}
      </p>
      <ProfileReadout person={s} staff={s} />
      <div className="split">
        <b>{s.wait || s.off ? availability(s) : moodName(s)}</b>
        <b>{Math.round(mood(s))} / 100</b>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
          gap: 7,
          marginTop: 8,
        }}
      >
        {needs.map((need, i) => (
          <div key={need} style={{ fontSize: 11 }}>
            <div className="split">
              <span>{need}</span>
              <b>{Math.round(s.needs[i] ?? 0)}</b>
            </div>
            <div style={{ height: 5, background: "#e7e5dc", marginTop: 3 }}>
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, s.needs[i] ?? 0))}%`,
                  height: "100%",
                  background: (s.needs[i] ?? 0) < 30 ? "#cb5b43" : "#148377",
                }}
              />
            </div>
          </div>
        ))}
        <div style={{ fontSize: 11 }}>
          <div className="split">
            <span>Energy</span>
            <b>{Math.round(s.energy)}</b>
          </div>
          <div style={{ height: 5, background: "#e7e5dc", marginTop: 3 }}>
            <div
              style={{
                width: `${Math.max(0, Math.min(100, s.energy))}%`,
                height: "100%",
                background: "#d49a32",
              }}
            />
          </div>
        </div>
        <div style={{ fontSize: 11 }}>
          <div className="split">
            <span>Morale</span>
            <b>{Math.round(s.morale)}</b>
          </div>
          <div style={{ height: 5, background: "#e7e5dc", marginTop: 3 }}>
            <div
              style={{
                width: `${Math.max(0, Math.min(100, s.morale))}%`,
                height: "100%",
                background: "#3245bf",
              }}
            />
          </div>
        </div>
      </div>
      <div style={box}>
        <h3>Check in</h3>
        <CareActions key={s.id} g={g} s={s} full />
      </div>
      <div style={box}>
        <h3>Assign a priority</h3>
        <div className="row" style={{ flexWrap: "wrap" }}>
          {depFocus.map((item, index) => (
            <button
              key={item}
              className={s.focus === index ? "active" : ""}
              style={button}
              onClick={() =>
                changeStaff(
                  (person) => {
                    person.focus = index;
                    if (!person.lastCare)
                      person.note = `Today's focus: ${item}.`;
                  },
                  `${staffLabel(s)} is focused on ${item.toLowerCase()}.`,
                )
              }
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div style={box}>
        <h3>Employment</h3>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <select
            aria-label="Reassign"
            disabled={s.off || pendingPersonnel(g, s)}
            value={s.dep}
            onChange={(e) =>
              changeStaff((x) => {
                x.dep = +e.target.value;
                x.focus = 0;
                x.role = 0;
                x.pay = Math.max(x.pay, annualPay(x.dep, 0, x.skill));
              }, "Reassigned")
            }
          >
            {[
              "Sales",
              "Marketing",
              "Operations",
              ...(g.edition > 1 ? ["Leadership"] : []),
            ].map((x, i) => (
              <option key={i} value={i}>
                {x}
              </option>
            ))}
          </select>
          <button
            disabled={s.off || pendingPersonnel(g, s)}
            onClick={() => {
              if (confirm("Pay four weeks of notice and let them go?")) {
                update((a) => {
                  const person = a.team.find((t) => t.id === id);
                  if (!person || person.off || pendingPersonnel(a, person))
                    return;
                  a.team = a.team.filter((t) => t.id !== id);
                  a.dismissed.push(id);
                  for (const colleague of a.team) delete colleague.bonds[id];
                  a.cost += s.pay / 13;
                  a.cash -= s.pay / 13;
                });
                panel("");
              }
            }}
          >
            Let go · {cash(s.pay / 13)}
          </button>
        </div>
        <p style={quiet}>
          {!s.wait &&
            !s.off &&
            g.clock > 12 &&
            g.clock < 25 &&
            tasks[activity(s, g.week)] + " · "}
          {!s.lastCare && (s.note || "Nothing to report.")}
          {s.over > 0 ? ` Overtime boost: ${s.over} weeks.` : ""}
        </p>
      </div>
      <div style={box}>
        <h3>Work relationships</h3>
        {relationships}
      </div>
    </section>
  );
}

function spaceBenefit(g: Game, index: number) {
  if (index !== 0 && index !== 6) return "";
  const without = { ...g, office: g.office.filter((id) => id !== index) };
  const withItem = { ...g, office: [...without.office, index] };
  const desks = deskCapacity(withItem) - deskCapacity(without);
  const change = Math.round(
    total(runningCosts(withItem)) - total(runningCosts(without)),
  );
  const cost =
    change === 0
      ? "No extra rent"
      : change < 0
        ? `Save ${cash(-change)}/week`
        : `Rent & bills +${cash(change)}/week`;
  return `+${desks} desks · ${cost}`;
}

export function Furnish({ g }: { g: Game }) {
  const [receipts, setReceipts] = React.useState<Record<number, string>>({});
  function purchase(index: number) {
    update((state) => {
      const result = buyFurniture(state, index);
      if (result) setReceipts((previous) => ({ ...previous, [index]: result }));
    });
  }
  return (
    <section className="officeShop">
      <dl>
        <div>
          <dt>Cash</dt>
          <dd>{cash(g.cash)}</dd>
        </div>
        <div>
          <dt>Weekly costs</dt>
          <dd>{cash(total(runningCosts(g)))}</dd>
        </div>
        <div>
          <dt>Desks</dt>
          <dd>{deskCapacity(g)}</dd>
        </div>
      </dl>
      <p>Keep upgrades across shows. Staff at work gain points up to 95.</p>
      {furniture.map((item, index) => {
        const owned = g.office.includes(index);
        const { now, weekly, blocked } = officeBenefit(g, index);
        const space = spaceBenefit(g, index);
        return (
          <div className="officeItem" key={item}>
            <strong id={`officeItem-${index}`}>{item}</strong>
            <div className="officeBenefits" id={`officeDetails-${index}`}>
              {!owned && <b>{now} now</b>}
              <div role="status">{receipts[index]}</div>
              {weekly && <div>{weekly}</div>}
              {space && <div>{space}</div>}
              {!owned && blocked && <em>{blocked}</em>}
            </div>
            <button
              aria-labelledby={`officeBuy-${index} officeItem-${index}`}
              id={`officeBuy-${index}`}
              aria-describedby={`officeDetails-${index}`}
              className={owned ? "installed" : ""}
              disabled={owned || !!blocked}
              onClick={() => purchase(index)}
            >
              {owned ? (
                <>
                  <Check size={16} />
                  Installed
                </>
              ) : (
                `Buy · ${cash(costs[index])}`
              )}
            </button>
          </div>
        );
      })}
    </section>
  );
}

export const avatarFields: {
  label: string;
  index: number;
  values: string[];
}[] = [
  { label: "Body shape", index: 0, values: ["Average", "Broad", "Compact"] },
  { label: "Skin tone", index: 1, values: skin.map((_, i) => `Tone ${i + 1}`) },
  {
    label: "Hair colour",
    index: 2,
    values: ["Dark brown", "Chestnut", "Golden", "Silver", "Black"],
  },
  { label: "Hair style", index: 3, values: ["Short", "Bun", "Curls", "Bald"] },
  { label: "Face", index: 4, values: ["Smile", "Serious", "Freckles"] },
  {
    label: "Clothes",
    index: 5,
    values: [
      "Teal jacket",
      "Ochre jumper",
      "Coral shirt",
      "Blue overshirt",
      "Green blazer",
      "Cream top",
      "Charcoal suit",
      "Berry cardigan",
    ],
  },
  { label: "Glasses", index: 6, values: ["No glasses", "Glasses"] },
  { label: "Headwear", index: 7, values: ["None", "Hijab", "Cap", "Beanie"] },
  {
    label: "Lanyard colour",
    index: 8,
    values: colours.map((_, i) => `Colour ${i + 1}`),
  },
  { label: "Trait one", index: 9, values: traits },
  { label: "Trait two", index: 10, values: traits },
  { label: "Mobility aid", index: 11, values: ["None", "Cane", "Wheelchair"] },
];
