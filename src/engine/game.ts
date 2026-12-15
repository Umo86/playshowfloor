import {
  type Season,
  type SeasonRecord,
  challenge,
  midpoint,
  validRecord,
  calendarWeeks,
} from "./calendar.ts";
import { listed, code, sqm, type Listing, type Plot } from "./layout.ts";
import { boostWeeks, kickoff, seasonBrief } from "../data/briefings.ts";
import {
  budgets,
  channels,
  dateFactor,
  roles,
  rules,
  sizes,
  types,
} from "../data/config.ts";
import {
  workStyle,
  validStyle,
  skillFor,
  leadership,
  limitLevels,
  moraleEffect,
  strain,
} from "./personality.ts";
import {
  annualPay,
  directorPay,
  emptyCosts,
  validCosts,
  runningCosts,
  remainingCosts,
  accumulate,
  total,
} from "./accounts.ts";
import { weeklyWellbeing } from "./wellbeing.ts";
import { tick } from "./office.ts";
import { income as collectSales, fillPlot } from "./tycoon.ts";

import { layoutBonus } from "./plan.ts";
import { exhibitorName, names, thoughts } from "../data/people.ts";
import { venues } from "../data/venues.ts";
import {
  capacity,
  chance,
  clamp,
  marketing,
  operations,
  random,
  results,
  salary,
} from "./formulas.ts";
export type Phase =
  "setup" | "plan" | "build" | "open" | "close" | "post" | "results" | "lost";
export function candidate(
  id: number,
  dep: number,
  skill = 35 + ((id * 31) % 58),
  role = id % roles[dep].length,
) {
  return {
    ...workStyle(id),
    customName: "",
    face: "",
    communityTitle: "",
    look: [] as number[],
    bio: "",
    pronouns: "",
    id,
    dep,
    skill,
    role,
    pay: annualPay(dep, role, skill),
    traits: [id % 8, (id + 3) % 8],
    needs: [78, 68, 65, 72, 63],
    morale: 68,
    energy: 78,
    focus: 0,
    wait: 0,
    over: 0,
    lastCare: "",
    weeksAway: 0,
    covered: false,
    coverRate: 0,
    off: false,
    away: "",
    bonds: {} as Record<number, number>,
    note: "Ready for the first briefing.",
    busy: 0,
  };
}
export type Staff = ReturnType<typeof candidate>;
export const staffName = (s: Staff) =>
  s.customName || names[s.id % names.length];
export type Item = {
  x: number;
  z: number;
  k: number;
  r: number;
  id: number;
  level?: number;
  plot?: Plot;
};
export type Stand = {
  id: number;
  size: number;
  value: number;
  shell: boolean;
  paid: boolean;
  earlyDiscount?: number;
};
export const directorLook = [0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0];
export const starterTeam = () =>
  [0, 0, 0, 1, 1, 2, 2].map((d, i) => candidate(i, d, 60));
export function businessState() {
  return {
    call: "" as
      | ""
      | "illness"
      | "baby"
      | "surgery"
      | "pay"
      | "withdrawal"
      | "dismissal"
      | "retention"
      | "sponsor"
      | "invoice"
      | "freight"
      | "print",
    target: -1,
    invoice: -1,
    due: 0,
    earlyDiscount: 0,
    retained: -1,
    sponsor: 0,
    sponsorResult: "",
    freight: 0,
    fees: 0,
  };
}
export function initial(seed = 1742, simple = false) {
  return {
    simple,
    business: businessState(),
    paidCosts: emptyCosts(),
    director: workStyle(),
    dismissed: [] as number[],
    replacement: false,
    brief: -1,
    rulings: [] as {
      week: number;
      choice: number;
      stage?: string;
      staffId?: number;
      standId?: number;
      kind?: "programme" | "suppliers";
      contract?: import("./suppliers.ts").SupplierQuote;
      picks?: number[];
      title: string;
      label: string;
      outcome?: string;
    }[],
    bio: "",
    pronouns: "",
    version: 2,
    elapsed: 0,
    running: false,
    stamp: 0,
    deals: [] as number[],
    lastDeal: 0,
    seed,
    phase: "setup" as Phase,
    step: 0,
    mode: 0,
    year: 2027,
    season: "Spring" as Season,
    planningWeeks: 52,
    career: [] as SeasonRecord[],
    reservePlots: [] as Item[],
    seasonBonus: 0,
    investment: 0,
    returning: 0,
    edition: 1,

    player: "Alex Reed",
    name: "Build North",
    strap: "Better places, together.",
    brand: ["#3045ba", "#ffb82b"],
    logo: "",
    avatar: [...directorLook],
    face: "",
    type: 0,
    venue: 0,
    date: 16,
    days: 2,
    gross: 5000,
    price: 350,
    ticket: 12,
    feet: false,
    low: false,
    sound: false,
    tutorial: true,
    team: starterTeam(),
    budgets: [...budgets],
    weights: channels.map((a) => a.map(() => 10)),
    spent: [0, 0, 0],
    office: [] as number[],
    week: 52,
    day: 1,
    period: 0,
    rep: rules.rep,
    cash: rules.cash,
    opening: rules.cash,
    loan: false,
    red: 0,
    history: [] as number[],
    cost: 0,
    received: 0,
    paidHire: 0,
    effective: 0,
    regs: 0,
    stands: [] as Stand[],
    feed: [] as string[],
    bonus: 0,
    reach: 0,
    card: -1,
    seen: [] as number[],
    items: [] as Item[],
    manual: false,
    customPlan: false,
    nextPlot: 1,
    push: 0,
    awards: [] as string[],
    incidents: [] as number[],
    clock: 0,
    resolved: 0,
    offset: 0,
    leads: 0,
    growth: 0,
    wing: 0,
    floorIncome: 0,
    floorCost: 0,
    archives: [] as string[],
  };
}
export type Game = ReturnType<typeof initial>;
export const hire = (g: Game) => venues[g.venue].rate * g.gross * (4 + g.days);
export const sold = (g: Game) => g.stands.reduce((a, s) => a + s.size, 0);
export const revenue = (g: Game) => g.stands.reduce((a, s) => a + s.value, 0);
export const payroll = (g: Game) => runningCosts(g).staff + directorPay / 52;
export function money(g: Game, value: number) {
  g.cash += value;
  if (value < 0) g.cost -= value;
  else g.received += value;
}
export function log(g: Game, s: string) {
  g.feed.unshift(s);
  g.feed.length = Math.min(14, g.feed.length);
}
export function sign(g: Game) {
  while (sold(g) > capacity(g.gross)) g.stands.pop();
  g.running = true;
  g.opening = g.cash;
  g.phase = "plan";
  g.step = 0;
  g.paidHire = hire(g) * 0.25;
  money(g, -g.paidHire);
  if (g.mode === 1 && g.edition === 1) {
    g.bonus = -18;
    money(g, -125000);
    for (let i = 0; i < 22; i++)
      g.stands.push({
        id: i,
        value: 12 * g.price * 0.75,
        size: 12,
        shell: true,
        paid: false,
      });
  }
  money(g, revenue(g) * 0.25);
  g.history = [g.cash];
  log(g, "Venue booked. The deposit has left the building.");
}
export const average = (a: number[]) =>
  a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
export const mood = (s: Staff) => average([...s.needs, s.energy, s.morale]);
export const moodName = (s: Staff) =>
  s.wait
    ? "Joining soon"
    : s.off
      ? s.away || "Resting"
      : mood(s) > 80
        ? "Inspired"
        : mood(s) > 70
          ? "In the zone"
          : mood(s) > 50
            ? "Steady"
            : mood(s) > 35
              ? "Frazzled"
              : "Fed up";
export const power = (s: Staff) =>
  s.wait
    ? 0
    : s.off
      ? s.covered && s.weeksAway > 0
        ? s.skill * 0.85
        : 0
      : skillFor(s) *
        (1 + clamp((mood(s) - 66) / 180, -0.15, 0.15)) *
        (s.over > 0 ? 1.18 : 1) *
        (s.traits.includes(4) ? (s.dep === 0 ? 1.02 : 0.94) : 1) *
        (1 + clamp(average(Object.values(s.bonds)) / 1000, -0.06, 0.06));
export const sum = (g: Game, d: number) =>
  leadership(g, d) *
  g.team.filter((s) => s.dep === d).reduce((a, s) => a + power(s), 0);
export function share(g: Game, d: number, i: number) {
  return g.weights[d][i] / Math.max(0.001, average(g.weights[d]));
}
export function mix(g: Game, d: number) {
  return average(
    g.weights[d].map(
      (_, i) =>
        Math.sqrt(share(g, d, i)) *
        (d === 0 ? 1 + 0.25 * Math.sin(((i + g.type) * Math.PI) / 3) : 1),
    ),
  );
}
export const turnout = (g: Game) => {
  let [a, b, , , c] = venues[g.venue].ratings;
  return (
    dateFactor(g.date) *
    (1 + (a + b + c - 9) * 0.02) *
    clamp(1 + g.reach / 100, 0.35, 1.5) *
    (types[g.type].public ? Math.exp((12 - g.ticket) * 0.038) : 1)
  );
};
export function report(g: Game) {
  const t = types[g.type],
    sqm = sold(g),
    income = revenue(g),
    cap = capacity(g.gross),
    visitors = Math.round(g.regs * 0.45 * turnout(g));
  const active = (d: number, f: number) =>
    g.team.filter((s) => s.dep === d && s.focus === f && power(s) > 0).length;
  const op = operations(
    sqm,
    g.budgets[1] *
      (1 + 0.035 * active(2, 2)) *
      (1 + (venues[g.venue].ratings[3] - 3) * 0.03),
    sum(g, 2) + sum(g, 3) * 0.25,
    income,
  );
  const r = results(
    income,
    visitors,
    cap,
    sqm,
    t.wanted,
    op.quality,
    g.customPlan && sqm ? income / sqm : g.price,
    t.reference,
    g.rep,
  );
  // A quick string of positive calls cannot mask an under-staffed build.
  // Up to 80 points come from price, attendance and operations. Service
  // starts at 10 and has diminishing returns over the course of the show.
  const service = 10 + 10 * Math.tanh(g.bonus / 23);
  const score = !sqm
    ? 0
    : clamp(
        0.8 * r.exhibitorScore * (1 + layoutBonus(g)) +
          service -
          (g.avatar.slice(9, 11).includes(0) ? 1 : 0) +
          2 * active(2, 1) -
          (!g.simple && g.push === 2 ? 5 : 0) -
          g.team.filter((s) => s.dep === 0 && s.traits.includes(0)).length * 2,
      );
  const extras = Math.round(
      sqm * rules.extras * (0.65 + Math.min(1, op.quality) * 0.35),
    ),
    tickets = visitors * (t.public ? g.ticket : 1.25),
    sponsor =
      r.sponsorship *
      (1 +
        g.team.filter((s) => s.dep === 0 && s.focus === 2 && power(s) > 0)
          .length *
          0.16);
  const production =
    sqm * rules.delivery[g.type] + (t.public ? visitors * rules.ticketCost : 0);
  const other = extras + tickets + sponsor,
    charges =
      production +
      op.emergencyCost +
      op.refunds +
      (g.loan ? rules.interest : 0);
  return {
    production,
    visitors,
    sqm,
    income,
    score,
    service,
    op,
    extras,
    tickets,
    sponsor,
    other,
    charges,
    rebook: clamp(
      (score - 40) / 70 + g.push * 0.04 + 0.025 * active(0, 1),
      0,
      0.75,
    ),
    visitorScore: clamp(
      45 -
        (g.deals.includes(0) ? 1 : 0) +
        Math.min(1, op.quality) * 40 +
        (service - 10) +
        Math.min(18, g.reach) * 0.22,
    ),
    rep: (g.rep + score) / 2,
    profit: g.received - g.cost,
  };
}
// Project the remaining trading weeks at the current rates. The copy uses the
// same buyers, costs and venue instalments as play. Future offers and the
// seasonal target are excluded until the player earns them.
export function forecast(g: Game) {
  if (g.phase === "lost" || g.phase === "results")
    return {
      income: g.received,
      costs: g.cost,
      profit: g.received - g.cost,
      committed: 0,
    };
  const committed =
    hire(g) -
    g.paidHire +
    g.budgets.reduce((a, b, i) => a + b - g.spent[i], 0) +
    total(remainingCosts(g));
  let projected = g;
  if (g.phase === "plan" || g.phase === "setup") {
    projected = structuredClone({
      ...g,
      logo: "",
      face: "",
      career: [],
      archives: [],
    });
    if (projected.phase === "setup") sign(projected);
    // Report the whole shortfall even when the player may need a loan.
    projected.mode = 2;
    if (projected.business.invoice >= 0 && !projected.business.due)
      projected.business.due = 8;
    for (
      let left = Math.min(52, projected.week);
      left > 0 && projected.phase === "plan";
      left--
    ) {
      collectSales(projected);
      weekly(projected);
      fillPlot(projected);
    }
  }
  const r = report(projected);
  const income = projected.received + r.other,
    costs = projected.cost + r.charges;
  return { committed, income, costs, profit: income - costs };
}
// Price-sensitive leads skip unaffordable plots, leaving those plots editable.
export const maxRate = (g: Game) => Math.round(types[g.type].reference * 2.5);
export function bookListing(g: Game, limit = maxRate(g)) {
  const a = g.items.find(
    (a): a is Listing => listed(a) && a.plot.rate <= limit,
  );
  if (
    !g.customPlan ||
    !a ||
    g.phase !== "plan" ||
    sold(g) + sqm(a) > capacity(g.gross)
  )
    return false;
  let id = g.offset++;
  while (g.stands.some((s) => s.id === id)) id = g.offset++;
  const size = sqm(a),
    value = Math.round(size * a.plot.rate * 100) / 100,
    paid = g.week <= 12;
  a.id = id;
  g.stands.push({ id, size, value, shell: true, paid });
  const receipt = value * (paid ? 1 : 0.25);
  money(g, receipt);
  money(g, 950);
  g.floorIncome += 950;
  log(
    g,
    code(a.plot) +
      " sold to " +
      exhibitorName(id, g.type) +
      " · " +
      size +
      " m² × £" +
      a.plot.rate +
      " · £" +
      value.toLocaleString("en-GB"),
  );
  return true;
}
export const budgetPayment = (remaining: number, i: number, w: number) =>
  remaining / (i === 0 && w > 20 ? w + 12 : w);
export const venuePayment = (g: Game, w: number) =>
  hire(g) * (w === midpoint(g) ? 0.25 : w === 6 ? 0.5 : 0);
export function weekly(g: Game) {
  tick(g, rules.seconds);
  const w = g.week,
    t = types[g.type],
    rng = random(g.seed + w * 9901),
    cap = capacity(g.gross),
    v = venues[g.venue];
  const before = g.stands.length;
  if (w === midpoint(g) || w === 6) {
    const bill = venuePayment(g, w);
    money(g, -bill);
    g.paidHire += bill;
    log(g, "Venue instalment paid • £" + bill.toLocaleString("en-GB"));
  }
  if (w === 12) {
    for (const s of g.stands)
      if (!s.paid && s.id !== g.business.invoice) {
        money(g, s.value * 0.75);
        s.paid = true;
      }
    log(
      g,
      g.business.invoice >= 0
        ? "Accounts collected all but one balance."
        : "Exhibitor balances collected. Accounts can breathe.",
    );
  }
  if (g.business.invoice >= 0 && g.business.due === w) {
    const s = g.stands.find((s) => s.id === g.business.invoice);
    if (s && !s.paid) {
      money(g, s.value * 0.75);
      s.paid = true;
      log(
        g,
        "Payment plan settled · £" +
          Math.round(s.value * 0.75).toLocaleString("en-GB") +
          " received.",
      );
    }
    g.business.invoice = -1;
    g.business.due = 0;
  }
  const costs = runningCosts(g);
  money(g, -total(costs));
  accumulate(g.paidCosts, costs);
  g.budgets.forEach((b, i) => {
    const spend = budgetPayment(b - g.spent[i], i, w);
    g.spent[i] += spend;
    money(g, -spend);
    if (i === 0) {
      const m = marketing(
        g.effective,
        spend *
          mix(g, 0) *
          (1 -
            0.04 *
              g.team.filter((s) => s.dep === 1 && s.focus === 1 && power(s) > 0)
                .length),
        sum(g, 1),
        b,
        g.rep,
        t.audience,
      );
      g.effective = m.effective;
      g.regs = m.registrations;
    }
  });
  let sqm = sold(g);
  const leader = g.avatar.slice(9, 11);
  const priority = g.rulings.find((r) => r.week === g.planningWeeks);
  const launch = g.planningWeeks === 52 ? kickoff : seasonBrief(g);
  const lift =
    (priority && w > g.planningWeeks - boostWeeks
      ? 1 + (launch.choices[priority.choice]?.sales ?? 0) / 100
      : 1) *
    (leader.includes(3) ? 1.03 : 1) *
    (leader.includes(4) ? 1.02 : 1) *
    Math.pow(
      3 / Math.max(3, g.team.filter((s) => s.dep === 0 && !s.wait).length),
      0.72,
    ) *
    (1 + 0.15 * Math.min(1, (g.budgets[2] / 60000) * mix(g, 2))) *
    (1 + (v.ratings[2] - 3) * 0.05) *
    dateFactor(g.date) *
    (1 +
      0.04 *
        g.team.filter((s) => s.dep === 1 && s.focus === 1 && power(s) > 0)
          .length);
  for (const s of g.team.filter((s) => s.dep === 0)) {
    const p =
      power(s) *
      leadership(g, 0) *
      (s.traits.includes(0) ? 1.08 : leader.includes(0) ? 1.01 : 1) *
      (s.traits.includes(3) ? 1.04 : 1) *
      (s.focus === 0 ? 1 : 0.88);
    for (let i = 0; i < 12; i++) {
      const ceiling = maxRate(g);
      const offer = g.customPlan
        ? g.items.find((a): a is Listing => listed(a) && a.plot.rate <= ceiling)
        : undefined;
      if (g.customPlan ? !offer : g.price > ceiling) break;
      const quote = offer?.plot.rate ?? g.price;
      if (
        rng() >=
        chance(
          p,
          t.reference,
          quote,
          g.rep,
          g.regs,
          cap,
          t.wanted,
          w,
          g.stands.length,
          t.pool,
        ) *
          Math.min(1, ((1.5 * t.reference) / quote) ** 3) *
          lift
      )
        continue;
      if (g.customPlan) {
        bookListing(g);
        continue;
      }
      const size = sizes[Math.floor(rng() * 6)];
      if (sqm + size > cap) continue;
      const shell = rng() < 0.62,
        value = Math.round(size * g.price * (shell ? 1.035 : 0.945));
      let id = g.offset++;
      while (g.stands.some((a) => a.id === id)) id = g.offset++;
      g.stands.push({ id, size, value, shell, paid: w <= 12 });
      sqm += size;
      money(g, value * (w <= 12 ? 1 : 0.25));
    }
  }
  log(
    g,
    "Week " +
      w +
      " • " +
      (g.stands.length - before) +
      " stands signed, " +
      Math.round(g.regs).toLocaleString("en-GB") +
      " registered.",
  );
  strain(
    g.director,
    g.team.some((s) => s.over > 0 && !s.off && !s.wait),
  );
  for (const s of [...g.team]) {
    if (s.wait) {
      s.wait--;
      continue;
    }
    const rest = s.off;
    strain(s, s.over > 0 && !rest, rest);
    weeklyWellbeing(s, g, rng);
    if (s.weeksAway > 0 && --s.weeksAway === 0) {
      log(g, staffName(s) + " is back from " + s.away.toLowerCase() + ".");
      s.covered = false;
      s.coverRate = 0;
    }
    s.off = s.weeksAway > 0;
    if (!s.off) s.away = "";
    s.over = Math.max(0, s.over - 1);
    s.note = s.off ? s.away : thoughts[Math.floor(rng() * thoughts.length)];
    if (s.off) continue;
    const peer = g.team[Math.floor(rng() * g.team.length)];
    if (peer && peer !== s) {
      const old = s.bonds[peer.id] || 0,
        delta =
          (s.id + peer.id) % 5 === 0
            ? -7
            : 4 +
              (s.traits.includes(7) || g.avatar.slice(9, 11).includes(7)
                ? 3
                : 0);
      s.bonds[peer.id] = peer.bonds[s.id] = clamp(
        old +
          delta +
          Math.round(
            moraleEffect(s.profile) * 2 + moraleEffect(peer.profile) * 2,
          ),
        -70,
        70,
      );
      if (old <= 25 && old + delta > 25)
        log(
          g,
          staffName(s) +
            " and " +
            staffName(peer) +
            " now trust each other with the master plan.",
        );
    }
    if (!rest && s.energy < 23) {
      s.off = true;
      s.away = "Off sick";
      log(g, staffName(s) + " is off sick after too many late nights.");
    }
    if (!rest && s.morale < 15) {
      g.team.splice(g.team.indexOf(s), 1);
      log(g, staffName(s) + " resigned after sustained overwork.");
    }
  }

  g.history.push(g.cash);
  g.red = g.cash < rules.limit && g.mode !== 2 ? g.red + 1 : 0;
  g.clock = 0;
  g.leads = 0;
  if (!--g.week) g.phase = "build";
  if (g.red >= 4) closeEarly(g);
  roundState(g);
}
export function closeEarly(g: Game) {
  if (g.phase !== "plan" && g.phase !== "build") return;
  money(g, -g.stands.reduce((v, s) => v + s.value * (s.paid ? 1 : 0.25), 0));
  if (g.loan) {
    g.cash -= rules.loan;
    money(g, -rules.interest);
  }
  g.running = false;
  g.phase = "lost";
  roundState(g);
}
export function settle(g: Game) {
  if (g.phase === "results" || g.phase === "lost") return;
  const r = report(g);
  const goal = challenge(g, r.visitors, r.sqm);
  g.seasonBonus = goal.met ? goal.reward : 0;
  money(g, g.seasonBonus);
  g.running = false;
  money(g, r.other);
  money(g, -r.charges);
  if (g.loan) g.cash -= rules.loan;
  g.phase = "results";
  roundState(g);
}
export function roundState(g: Game) {
  const fixed = (v: number) => Math.round(v * 1e6) / 1e6;
  for (const k of [
    "cash",
    "opening",
    "cost",
    "received",
    "paidHire",
    "effective",
    "regs",
    "rep",
    "bonus",
    "reach",
  ] as const)
    g[k] = fixed(g[k]);
  g.spent = g.spent.map(fixed);
  for (const s of g.team) {
    s.needs = s.needs.map(fixed);
    s.morale = fixed(s.morale);
    s.energy = fixed(s.energy);
    limitLevels(s);
  }
  if (g.history.length)
    g.history[g.history.length - 1] = fixed(g.history.at(-1)!);
}
export function encode(g: Game) {
  return JSON.stringify(g);
}
const validFace = (v: unknown) =>
  typeof v === "string" &&
  (!v ||
    (v.length <= 160000 &&
      /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(v)));
export function decode(raw: string): Game {
  let g = JSON.parse(raw);
  const legacy = g?.season === undefined;
  const oldRates = !g?.paidCosts;
  const useSimpleView = g?.simple === undefined;
  const legacyProfiles = g?.director === undefined;
  if (g?.version === 1 && Array.isArray(g.team)) {
    const base = initial(g.seed);
    g = {
      ...base,
      ...g,
      version: 2,
      venue: g.venue === 0 ? 0 : g.venue + 2,
      team: g.team.map((s: Staff) => ({
        ...candidate(s.id, s.dep, s.skill),
        ...s,
      })),
      clock: g.clock ?? 0,
      elapsed: 0,
      running: false,
    };
    if (g.avatar?.length === 11) g.avatar.push(0);
  }
  if (g?.version === 2) {
    if (useSimpleView)
      g.simple = g.phase === "plan" || (g.phase === "setup" && g.step === 0);
    if (legacy) {
      g.season = "Spring";
      if (!calendarWeeks("Spring").includes(g.date)) g.date = 16;
    }
    if (legacyProfiles) {
      g.director = workStyle();
      if (g.phase === "setup" && g.step > 0) g.step++;
      if (Array.isArray(g.team))
        g.team = g.team.map((s: Staff) => ({ ...workStyle(), ...s }));
    }
    if (oldRates && Array.isArray(g.team)) {
      g.paidCosts = emptyCosts();
      for (const s of g.team as Staff[])
        if (roles[s.dep]?.[s.role]) {
          const raises = Math.max(0, s.pay - salary(s.skill, s.dep === 2));
          s.pay = Math.max(s.pay, annualPay(s.dep, s.role, s.skill) + raises);
        }
    }
    g.face ??= "";
    if (Array.isArray(g.team))
      for (const person of g.team)
        if (person) {
          person.face ??= "";
          person.lastCare ??= "";
          person.weeksAway ??= 0;
          person.covered ??= false;
          person.coverRate ??= 0;
        }
    if (g.paidCosts) g.paidCosts.cover ??= 0;
    g.business = { ...businessState(), ...g.business };
    g.dismissed ??= [];
    g.replacement ??= false;
    g.planningWeeks ??= 52;
    g.career ??= [];
    g.reservePlots ??= [];
    g.seasonBonus ??= 0;
    g.returning ??= 0;
    g.investment ??= 0;
    g.customPlan ??= false;
    g.nextPlot ??= 1;
    g.floorIncome ??= 0;
    g.floorCost ??= 0;
    g.wing ??= 0;
    g.leads ??= 0;
    g.growth ??= 0;
  }
  if (g?.version === 2 && g.rulings === undefined) g.rulings = [];
  if (
    g?.version !== 2 ||
    !["Spring", "Autumn"].includes(g.season) ||
    ![26, 52].includes(g.planningWeeks) ||
    !Number.isSafeInteger(g.year) ||
    !Number.isSafeInteger(g.edition) ||
    g.edition < 1 ||
    !Array.isArray(g.career) ||
    !g.career.every(validRecord) ||
    !Array.isArray(g.reservePlots) ||
    ![g.seasonBonus, g.returning, g.investment].every(Number.isFinite) ||
    !Array.isArray(g.rulings) ||
    g.rulings.length > 80 ||
    g.rulings.some(
      (r: Game["rulings"][number]) =>
        !r ||
        !Number.isInteger(r.week) ||
        (r.stage !== undefined && typeof r.stage !== "string") ||
        (r.standId !== undefined && !Number.isSafeInteger(r.standId)) ||
        (r.picks !== undefined &&
          (!Array.isArray(r.picks) ||
            r.picks.length !== 6 ||
            r.picks.some((x) => x !== 0 && x !== 1))) ||
        (r.contract !== undefined &&
          (!r.contract ||
            typeof r.contract.name !== "string" ||
            ![r.contract.allowance, r.contract.total].every(Number.isFinite) ||
            !Array.isArray(r.contract.lines) ||
            r.contract.lines.length !== 6 ||
            r.contract.lines.some(
              (l) =>
                !l ||
                typeof l.company !== "string" ||
                typeof l.label !== "string" ||
                !Number.isFinite(l.cost),
            ))) ||
        !Number.isInteger(r.choice) ||
        (r.outcome !== undefined && typeof r.outcome !== "string") ||
        typeof r.label !== "string" ||
        typeof r.title !== "string",
    ) ||
    ![
      "",
      "illness",
      "baby",
      "surgery",
      "pay",
      "withdrawal",
      "dismissal",
      "retention",
      "sponsor",
      "invoice",
      "freight",
      "print",
    ].includes(g.business?.call) ||
    ![
      g.business.target,
      g.business.invoice,
      g.business.due,
      g.business.retained,
    ].every(Number.isSafeInteger) ||
    ![
      g.business.earlyDiscount,
      g.business.sponsor,
      g.business.freight,
      g.business.fees,
    ].every(Number.isFinite) ||
    typeof g.business.sponsorResult !== "string" ||
    typeof g.simple !== "boolean" ||
    !validCosts(g.paidCosts) ||
    !validStyle(g.director) ||
    typeof g.replacement !== "boolean" ||
    (g.replacement && g.phase !== "plan") ||
    !Array.isArray(g.dismissed) ||
    !g.dismissed.every(Number.isSafeInteger) ||
    (g.phase === "setup" &&
      (!Number.isInteger(g.step) || g.step < 0 || g.step > 5)) ||
    !Array.isArray(g.team) ||
    !venues[g.venue] ||
    !types[g.type] ||
    !Array.isArray(g.stands) ||
    g.stands.some(
      (s: Stand) =>
        !s ||
        !Number.isSafeInteger(s.id) ||
        s.id < 0 ||
        !Number.isFinite(s.value) ||
        s.value < 0 ||
        !Number.isFinite(s.size) ||
        s.size <= 0 ||
        (s.earlyDiscount !== undefined &&
          (!Number.isFinite(s.earlyDiscount) || s.earlyDiscount < 0)),
    ) ||
    !Array.isArray(g.weights) ||
    typeof g.customPlan !== "boolean" ||
    !Number.isSafeInteger(g.nextPlot) ||
    g.nextPlot < 1 ||
    !Array.isArray(g.items) ||
    [...g.items, ...g.reservePlots].some(
      (a: Item) =>
        !a ||
        (a.plot &&
          (!Number.isInteger(a.plot.number) ||
            ![a.plot.w, a.plot.d].every(
              (v) => Number.isInteger(v) && v >= 2 && v <= 12,
            ) ||
            !Number.isFinite(a.plot.rate) ||
            a.plot.rate <= 0)),
    ) ||
    !Number.isFinite(g.floorIncome) ||
    !Number.isFinite(g.floorCost) ||
    !Number.isInteger(g.wing) ||
    g.wing < 0 ||
    g.wing > 145 ||
    !Number.isFinite(g.cash) ||
    ![
      "plan",
      "setup",
      "open",
      "close",
      "build",
      "post",
      "lost",
      "results",
    ].includes(g.phase)
  )
    throw Error("This is not a valid game save.");
  if (
    !Array.isArray(g.deals) ||
    !Number.isFinite(g.elapsed) ||
    g.elapsed < 0 ||
    g.elapsed >= (["plan", "lost"].includes(g.phase) ? 25200 : 720) ||
    !validFace(g.face) ||
    !Array.isArray(g.avatar) ||
    g.avatar.length !== 12 ||
    g.team.some(
      (s: Staff) =>
        (!validFace(s.face) &&
          !(
            s.id > 1000000 &&
            s.face === "/api/characters/" + (s.id - 1000000) + "/face"
          )) ||
        typeof s.lastCare !== "string" ||
        typeof s.covered !== "boolean" ||
        !Number.isSafeInteger(s.weeksAway) ||
        s.weeksAway < 0 ||
        s.weeksAway > 104 ||
        !Number.isFinite(s.coverRate) ||
        s.coverRate < 0 ||
        (s.weeksAway > 0 && !s.off) ||
        (s.covered && !s.weeksAway) ||
        !Number.isFinite(s.pay) ||
        s.pay < 0 ||
        !roles[s.dep]?.[s.role] ||
        !Number.isSafeInteger(s.wait) ||
        s.wait < 0 ||
        !validStyle(s) ||
        !Array.isArray(s.look) ||
        !Array.isArray(s.needs) ||
        s.needs.length !== 5 ||
        ![s.energy, s.skill, s.morale, ...s.needs].every(Number.isFinite),
    ) ||
    typeof g.logo !== "string" ||
    (g.logo && !g.logo.startsWith("data:image/png;base64,"))
  )
    throw Error("Incompatible save");
  // Older careers branded the organiser separately. Only the event is playable.
  delete g.company;
  delete g.companyLogo;
  g.team.forEach(limitLevels);
  return g;
}
