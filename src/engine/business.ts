import {
  type Game,
  type Staff,
  type Stand,
  candidate,
  staffName,
  log,
  money,
} from "./game.ts";
import { option, type Briefing } from "../data/briefings.ts";
import { roles } from "../data/config.ts";
import { exhibitorName, sponsors, suppliers } from "../data/people.ts";
import { code } from "./layout.ts";
import { removeStaff } from "./hr.ts";
import { random } from "./formulas.ts";

const gb = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");
export const firm = (s: Stand, type: number) => exhibitorName(s.id, type);
const paid = (s: Stand) => s.value * (s.paid ? 1 : 0.25);
export const partner = (g: Game) => sponsors[g.seed % sponsors.length];
const pick = <T>(g: Game, list: T[]) =>
  list[Math.floor(random(g.seed + g.week * 717)() * list.length)];
const active = (s: Staff) => !s.wait && !s.off;

// Spread interruptions over the whole season. The save seed fixes the draw,
// including the second of the week, whichever speed the player uses.
export function interruption(g: Game) {
  const early = g.planningWeeks === 52;
  const shift = g.seed % 2;
  if (g.simple) {
    if (g.week === (early ? 42 : 23) - shift) return "withdrawal";
    if (g.week === (early ? 27 : 17) - shift) return "sponsor";
    return "";
  }
  if (g.week === (early ? 47 - shift : 24 - shift)) return "withdrawal";
  if (early && g.week === 38 + shift) return "retention";
  if (g.week === (early ? 30 - shift : 19))
    return early || g.seed % 4 === 0 ? "dismissal" : "retention";
  if (g.week === 14 + shift) return "sponsor";
  if (g.week === 7 - shift) return "freight";
  if (early && g.week === 22 - shift) return "print";
  return "";
}
export const interruptAt = (g: Game) =>
  12 + Math.floor(18 * random(g.seed + g.week * 133)());

export function incoming(g: Game, call: Game["business"]["call"]) {
  const b = g.business;
  if (!call || b.call) return;
  let target = -1;
  if (call === "withdrawal") {
    const stand = pick(
      g,
      g.stands.filter((s) => s.id !== b.invoice),
    );
    if (!stand) return;
    target = stand.id;
  }
  if (call === "dismissal" || call === "retention") {
    // No fictional misconduct is attributed to uploaded or custom colleagues.
    const pool = g.team.filter(
      (s) =>
        active(s) &&
        s.id < 100 &&
        !s.customName &&
        s.id !== b.retained &&
        g.team.some((x) => x.id !== s.id && x.dep === s.dep && active(x)),
    );
    const person =
      call === "retention"
        ? pool.sort((a, b) => b.skill - a.skill || a.morale - b.morale)[0]
        : (pick(
            g,
            pool.filter((s) => s.dep === 0),
          ) ?? pick(g, pool));
    if (!person || (call === "dismissal" && g.dismissed.length)) return;
    target = person.id;
  }
  if (call === "sponsor" && (g.regs < 500 || g.stands.length < 4))
    call = "print";
  if (call === "print" && !g.stands.length) return;
  if (call === "freight" && g.stands.length < 3) return;
  if (call === "invoice") target = b.invoice;
  b.call = call;
  b.target = target;
  log(g, "Incoming call · " + businessBrief(g)?.title);
}

// A customer misses the balance run. The deposit stays in the bank.
export function withhold(g: Game) {
  const list = g.stands
    .filter((s) => !s.paid)
    .sort((a, b) => b.value - a.value);
  const debtor = pick(g, list.slice(0, 4));
  if (debtor && g.business.invoice < 0) g.business.invoice = debtor.id;
}

function cover(g: Game, person: Staff) {
  let id = 7 + person.dep;
  while (g.team.some((s) => s.id === id) || g.dismissed.includes(id)) id += 4;
  return candidate(id, person.dep, Math.min(80, person.skill + 2), person.role);
}
export function nextBuyer(g: Game, s: Stand) {
  let id = g.offset;
  while (
    id === s.id ||
    exhibitorName(id, g.type) === firm(s, g.type) ||
    g.stands.some((x) => x.id === id)
  )
    id++;
  const plot = g.items.find((a) => a.id === s.id)?.plot;
  const rate = Math.max(
    0.01,
    Math.round((plot?.rate ?? s.value / s.size) * 85) / 100,
  );
  return { ...s, id, value: Math.round(rate * s.size * 100) / 100, rate };
}

export function businessBrief(g: Game): Briefing | undefined {
  const b = g.business;
  if (
    g.phase === "open" &&
    g.day === 1 &&
    (g.simple || g.period === 3) &&
    b.sponsor > 0 &&
    !b.sponsorResult
  ) {
    const crowd = Math.round(g.regs * 0.45).toLocaleString("en-GB");
    const ownStage = g.items.some((a) => a.k === 2 && a.level);
    const cost = ownStage ? 750 : 3900;
    return {
      department: 0,
      source: "Partnerships",
      title: "Your sponsor is at the stage",
      detail:
        partner(g) +
        " · " +
        gb(b.sponsor) +
        " paid · " +
        crowd +
        " expected visitors",
      text: "The morning session ran over. Your sponsor’s buyer introductions start in ten minutes. Where will you put them?",
      choices: [
        {
          ...option(
            ownStage
              ? "Use your stage and bring in a host"
              : "Hire a second room and host",
            -cost,
            1,
            1,
            3,
          ),
          outcome: "Deliver the full session.",
        },
        {
          ...option("Run smaller tours on the floor", 0, 0, -2, 2, 0, -7),
          outcome: "Keep the fee. The team gives up a break.",
        },
        {
          ...option("Cancel and repay the fee", -b.sponsor, 0, 3, -4),
          outcome: "Release the team. The sponsor walks away.",
        },
      ],
    };
  }
  if (g.phase !== "plan" || !b.call) return;
  const s = g.stands.find((s) => s.id === b.target);
  const p = g.team.find((s) => s.id === b.target);
  if (b.call === "withdrawal" && s) {
    const plot = g.items.find((a) => a.id === s.id)?.plot;
    const alt = nextBuyer(g, s);
    return {
      department: 0,
      source: "Exhibitor services",
      title: firm(s, g.type) + " pulled out",
      detail:
        (plot ? code(plot) + " · " : "") +
        s.size +
        " m² · " +
        gb(s.value) +
        " contract · " +
        gb(paid(s)) +
        " paid",
      text:
        "Their product launch slipped and they’ve cancelled the stand. " +
        firm(alt, g.type) +
        " can take the same space today at a 15% discount.",
      choices: [
        {
          ...option("Sign the waiting exhibitor", paid(alt) - paid(s), 0, 0, 0),
          outcome:
            gb(alt.value) + " secured after refunding the original payment.",
        },
        {
          ...option("Refund and put it back on sale", -paid(s), 0, 0, 3),
          outcome: "Sales can sell the space again at full price.",
        },
        {
          ...option("Keep the cancellation fee", 0, 0, 0, -3),
          outcome:
            "Keep " +
            gb(paid(s)) +
            " and reopen the space. Other exhibitors object.",
        },
      ],
    };
  }
  if (b.call === "invoice" && s) {
    const owed = s.value * 0.75;
    return {
      department: 3,
      source: "Credit control",
      title: firm(s, g.type) + " missed the payment run",
      detail: gb(owed) + " outstanding · " + gb(paid(s)) + " deposit held",
      text: "Their purchase order is stuck with procurement. Your last venue instalment is due in week 6. Do you need the cash today?",
      choices: [
        {
          ...option("Agree a payment plan", 0, 0, 0, 1),
          outcome: gb(owed) + " comes in during week 8.",
        },
        {
          ...option("Offer 5% off the balance", owed * 0.95, 0, 0, 0),
          outcome: "Collect today and write off " + gb(owed * 0.05) + ".",
        },
        {
          ...option("End the contract", 0, 0, 0, -2),
          outcome: "Keep the deposit. Sales can refill " + s.size + " m².",
        },
      ],
    };
  }
  if (b.call === "dismissal" && p) {
    const next = cover(g, p),
      notice = p.pay / 13;
    return {
      department: p.dep,
      source: "Human Resources",
      title: "HR has dismissed " + staffName(p),
      detail:
        roles[p.dep][p.role] +
        " · " +
        gb(notice) +
        " notice included in each option",
      text:
        "An investigation confirmed duplicate expense claims. HR has closed the case. " +
        staffName(next) +
        " can take over the accounts on " +
        gb(next.pay) +
        " a year.",
      choices: [
        {
          ...option(
            "Pay an agency for an immediate start",
            -notice - next.pay * 0.1,
            0,
            1,
            0,
          ),
          outcome: "No gap in cover. Includes a 10% agency fee.",
        },
        {
          ...option(
            "Wait three weeks for the new hire",
            -notice,
            0,
            -1,
            0,
            0,
            -3,
          ),
          outcome: "The team covers the gap. Pay starts on arrival.",
        },
        {
          ...option("Leave the position vacant", -notice, 0, -3, 0, 0, -6),
          outcome: "Lose one team member. Hire later in Team.",
        },
      ],
    };
  }
  if (b.call === "retention" && p) {
    return {
      department: p.dep,
      source: "People & culture",
      title: "A rival wants " + staffName(p),
      detail:
        roles[p.dep][p.role] + " · " + gb(p.pay) + "/yr · Skill " + p.skill,
      text: "A competing show has offered a pay rise. The team member would also stay for a training course and a clear route to promotion.",
      choices: [
        {
          ...option("Fund the training course", -2400, 0, 1, 0),
          outcome:
            "They stay and gain " +
            Math.min(3, 95 - p.skill) +
            " skill points.",
        },
        {
          ...option("Match the offer", 0, 0, 2, 0),
          outcome: "Salary rises to " + gb(p.pay + 3500) + "/yr, starting now.",
        },
        {
          ...option("Accept their resignation", 0, 0, -2, 0),
          outcome: "They leave today. Their salary comes off payroll.",
        },
      ],
    };
  }

  if (b.call === "sponsor") {
    const fee = Math.min(
      26000,
      6000 +
        Math.floor(g.regs / 500) * 500 +
        Math.min(5000, 100 * g.stands.length),
    );
    return {
      department: 0,
      source: "Commercial director",
      title: partner(g) + " wants the buyer programme",
      detail:
        Math.round(g.regs).toLocaleString("en-GB") +
        " registrations · " +
        g.stands.length +
        " exhibitors",
      text: "The buyer list is growing. They’ll pay upfront for introductions on the first afternoon, or buy a smaller branding package with no hosting.",
      choices: [
        {
          ...option("Sell the hosted session", fee, 1, 0, 0),
          outcome: "Deliver it on day one. A stage upgrade cuts the cost.",
        },
        {
          ...option(
            "Sell lanyard branding only",
            Math.round(fee * 0.42),
            0,
            0,
            0,
          ),
          outcome: "No hosting commitment.",
        },
        option("Keep the programme independent", 0, 3, 1, 2),
      ],
    };
  }
  if (b.call === "print") {
    const count = Math.max(1, Math.ceil(g.stands.length / 8));
    return {
      department: 1,
      source: "Production",
      title: "The show guide is going to print",
      detail:
        count +
        " missing exhibitor listings · " +
        g.stands.length +
        " signed stands",
      text:
        "Several exhibitors missed the artwork deadline. " +
        suppliers.print +
        " can hold the press until Friday for a fee. Sales wants their clients included.",
      choices: [
        option("Pay for a late print slot", -550 - count * 45, 1, 0, 2),
        option("Ask the team to chase artwork tonight", 0, 0, -1, 1, 0, -6),
        option("Put late entries online only", 0, 2, 0, -3),
      ],
    };
  }
  if (b.call === "freight") {
    const crates = Math.ceil(g.stands.length * 0.15);
    return {
      department: 2,
      source: "Freight contractor",
      title: "A delivery slot has disappeared",
      detail: crates + " loads affected · " + g.stands.length + " exhibitors",
      text:
        "The venue has cut loading hours. " +
        suppliers.freight +
        " can unload overnight. Otherwise your operations team will start build-up short of time.",
      choices: [
        {
          ...option("Reserve the night crew", -1000 - 95 * crates, 0, 2, 1),
          outcome: "Keep the original move-in schedule.",
        },
        {
          ...option("Move deliveries to build-up", 0, 0, 0, 0),
          outcome: "The dock will need extra cover on day one.",
        },
        option("Split the cost with exhibitors", -500 - 45 * crates, 0, 0, -2),
      ],
    };
  }
}

function release(g: Game, s: Stand) {
  g.stands = g.stands.filter((a) => a !== s);
  const a = g.items.find((a) => a.id === s.id);
  if (a?.plot) {
    a.id = -1000 - a.plot.number;
    a.k = 0;
  } else if (a) g.items = g.items.filter((x) => x !== a);
}

// Refunds reverse receipts. Agency, notice and contractor payments are costs.
export function applyBusiness(g: Game, index: number, cash: number) {
  const b = g.business;
  if (g.phase === "open") {
    b.sponsorResult = [
      "Hosted session delivered",
      "Replaced by floor tours",
      "Fee refunded",
    ][index];
    if (index === 2) {
      g.received += cash;
      g.cash += cash;
    } else money(g, cash);
    return;
  }
  const s = g.stands.find((s) => s.id === b.target);
  const p = g.team.find((s) => s.id === b.target);
  if (b.call === "withdrawal" && s) {
    g.cash += cash;
    g.received += cash;
    if (index === 0) {
      const next = nextBuyer(g, s);
      const a = g.items.find((x) => x.id === s.id);
      if (a) {
        a.id = next.id;
        if (a.plot) a.plot.rate = next.rate;
      }
      g.offset = next.id + 1;
      s.id = next.id;
      delete s.earlyDiscount;
      s.value = next.value;
    } else {
      if (index === 2) b.fees += paid(s);
      release(g, s);
    }
  } else {
    money(g, cash);
    if (b.call === "invoice" && s) {
      if (index === 0) b.due = 8;
      else {
        if (index === 1) {
          s.earlyDiscount = s.value * 0.75 - cash;
          s.value = paid(s) + cash;
          s.paid = true;
        } else {
          b.fees += paid(s);
          release(g, s);
        }
        b.invoice = -1;
      }
    } else if (b.call === "dismissal" && p) {
      const next = cover(g, p);
      removeStaff(g, p.id);
      if (index !== 2) {
        next.wait = index === 1 ? 3 : 0;
        g.team.push(next);
      }
    } else if (b.call === "retention" && p) {
      if (index !== 2) b.retained = p.id;
      if (index === 0) p.skill = Math.min(95, p.skill + 3);
      if (index === 1) p.pay += 3500;
      if (index === 2) removeStaff(g, p.id);
    } else if (b.call === "sponsor") {
      b.sponsor = cash;
      if (index === 1) b.sponsorResult = "Lanyard branding";
    } else if (b.call === "freight" && index === 1)
      b.freight = Math.ceil(g.stands.length * 0.15);
  }
  b.call = "";
  b.target = -1;
}
export function followUp(g: Game) {
  const b = g.business;
  const s = g.stands.find((s) => s.id === b.invoice);
  return [
    s
      ? firm(s, g.type) +
        " · " +
        gb(s.value * 0.75) +
        " due " +
        (b.due ? "week " + b.due : "now")
      : "",
    b.sponsor
      ? partner(g) +
        " · " +
        gb(b.sponsor) +
        " · " +
        (b.sponsorResult || "Host buyers on day one")
      : "",
    b.freight
      ? b.freight + " extra loads due at the dock on build day one"
      : "",
    b.fees ? "Cancellation fees retained · " + gb(b.fees) : "",
    b.earlyDiscount ? "Early payment discounts · " + gb(b.earlyDiscount) : "",
  ].filter(Boolean);
}
