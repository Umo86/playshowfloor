import React from "react";
import { annualPay, runningCosts, total } from "./engine/accounts";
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
  const action = (
    kind: "coffee" | "praise" | "checkin" | "overtime" | "leave",
  ) =>
    update((state) => {
      const person = state.team.find((member) => member.id === id);
      if (!person) return;
      if (kind === "coffee") {
        if (state.mode !== 2 && state.cash < 35) return;
        state.cash -= 35;
        state.cost += 35;
        person.needs[0] = Math.min(100, person.needs[0] + 12);
        person.needs[1] = Math.min(100, person.needs[1] + 8);
        person.note = "A proper cup of tea and a moment to reset.";
      }
      if (kind === "praise") {
        person.morale = Math.min(
          100,
          person.morale +
            (person.traits.includes(6) || state.avatar.slice(9, 11).includes(6)
              ? 17
              : person.morale < 45
                ? 7
                : 12),
        );
        person.needs[4] = Math.min(100, person.needs[4] + 16);
        person.note = "Good work noticed. It makes a difference.";
      }
      if (kind === "checkin") {
        person.needs[2] = Math.min(100, person.needs[2] + 14);
        person.needs[3] = Math.min(100, person.needs[3] + 8);
        person.morale = Math.min(100, person.morale + 4);
        person.note = "Had a useful check-in with the organiser.";
      }
      if (kind === "overtime") {
        person.over = 3;
        person.energy = Math.max(0, person.energy - 10);
        person.note = "Staying late for the push. Keep an eye on their energy.";
      }
      if (kind === "leave") {
        person.off = true;
        person.energy = Math.min(100, person.energy + 14);
        person.needs[0] = Math.min(100, person.needs[0] + 10);
        person.note = "Taking a well-earned day away from the inbox.";
      }
    });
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
        <button onClick={() => panel("")}>Close</button>
      </div>
      <p style={quiet}>
        {s.pronouns} {s.bio || cvs[s.id % cvs.length]} ·{" "}
        {s.traits.map((t) => traits[t]).join(" / ")}{" "}
        {s.wait ? `Joining in ${s.wait} weeks.` : ""}
      </p>
      <ProfileReadout person={s} staff={s} />
      <div className="split">
        <b>{moodName(s)}</b>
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
        <h3>Give them a focus</h3>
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
        <h3>Check in</h3>
        <p style={quiet}>
          Small gestures steady the team; overtime brings a short-lived push and
          uses energy.
        </p>
        <div className="row" style={{ flexWrap: "wrap" }}>
          <button
            style={button}
            disabled={g.mode !== 2 && g.cash < 35}
            onClick={() => action("coffee")}
          >
            Tea and a breather · £35
          </button>
          <button style={button} onClick={() => action("praise")}>
            Recognise good work
          </button>
          <button style={button} onClick={() => action("checkin")}>
            Have a proper chat
          </button>
          <button style={button} onClick={() => action("overtime")}>
            Ask for overtime · 3 weeks
          </button>
          <button style={button} onClick={() => action("leave")}>
            Send home · time off
          </button>
          <button
            onClick={() =>
              changeStaff((x) => {
                x.needs[3] = Math.min(100, x.needs[3] + 12);
                x.needs[4] = Math.min(
                  100,
                  x.needs[4] + (x.morale > 55 ? 5 : -4),
                );
                x.note = "Feedback taken on board.";
              }, "Feedback given")
            }
          >
            Coach & give feedback
          </button>
          <button
            disabled={s.skill >= 95}
            onClick={() =>
              update((a) => {
                const x = a.team.find((t) => t.id === id)!;
                x.skill = Math.min(95, x.skill + 3);
                a.cash -= 2800;
                a.cost += 2800;
              })
            }
          >
            Train · £2,800
          </button>
          <button
            onClick={() =>
              changeStaff((x) => {
                x.pay += 2000;
                x.morale = Math.min(100, x.morale + 10);
              }, "Pay increased")
            }
          >
            Raise · £2,000/year
          </button>
          <select
            aria-label="Reassign"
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
            disabled={!!g.business.call && g.business.target === s.id}
            onClick={() => {
              if (confirm("Pay four weeks of notice and let them go?")) {
                update((a) => {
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
          {g.clock > 12 && g.clock < 25 && tasks[activity(s, g.week)] + " · "}
          {s.note || "Nothing to report."}
          {s.over > 0 ? ` Overtime boost: ${s.over} weeks.` : ""}
          {s.off ? " Away this week." : ""}
        </p>
      </div>
      <div style={box}>
        <h3>Work relationships</h3>
        {relationships}
      </div>
    </section>
  );
}

export function Furnish({ g }: { g: Game }) {
  return (
    <section style={{ maxWidth: 540, width: "100%" }}>
      <h2>Office shop</h2>
      <p style={quiet}>
        Running costs are {cash(total(runningCosts(g)))}/week. Furniture is a
        one-off purchase. A larger studio changes the rent and bills.
      </p>
      <div style={{ display: "grid", gap: 8 }}>
        {furniture.map((item, index) => {
          const count = g.office.filter((id) => id === index).length;
          const price = costs[index] ?? 0;
          return (
            <div
              className="split line"
              key={item}
              style={{ gap: 8, alignItems: "center" }}
            >
              <div>
                <b>{item}</b>
                <small>
                  {count ? `Owned · ${count}` : "Not yet installed"}
                  {index === 0
                    ? " · 2 seats, saving up to £190/week on overflow desks"
                    : index === 6 && !count
                      ? " · 6 more desks · business costs " +
                        cash(
                          total(
                            runningCosts({ ...g, office: [...g.office, 6] }),
                          ),
                        ) +
                        "/wk"
                      : index === 1
                        ? " · makes coffee breaks possible"
                        : index === 2
                          ? " · a quiet spot for meetings"
                          : ""}
                </small>
              </div>
              <button
                style={button}
                disabled={count > 0 || (g.mode !== 2 && g.cash < price)}
                onClick={() =>
                  update((state) => {
                    if (state.mode !== 2 && state.cash < price) return;
                    state.cash -= price;
                    state.cost += price;
                    state.office.push(index);
                  })
                }
              >
                Buy · {cash(price)}
              </button>
            </div>
          );
        })}
      </div>
      <p style={quiet}>
        Cash available: <b>{cash(g.cash)}</b>. Furniture is kept between
        editions.
      </p>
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
