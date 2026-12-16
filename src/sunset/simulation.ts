import * as Sales from "./sales.ts";
import * as Events from "./incidents.ts";
import { adEfficiency, commercialFollowup } from "./commercialCases.ts";
import * as Ops from "./ops.ts";
import * as P from "./peopleEvents.ts";
import roster from "../../docs/ShowFloor/roster.json";
import { exhibitorName } from "../data/people.ts";
import { venues } from "../data/venues.ts";

export const departments = ["Sales", "Operations", "Marketing", "Content"];
export const shows = [
  "Wave Expo",
  "Construction",
  "Food & hospitality",
  "Design & interiors",
  "Garden festival",
  "Adventure travel",
];
export const halls = ["Sunset Quay", ...venues.map((v) => v.name)];
export const freeHalls = halls.length;
halls.push(
  "Coral Point · Miami",
  "Glass Harbour · Dubai",
  "Neon Ridge · Las Vegas",
);
export const traits = [
  "Leadership",
  "Negotiation",
  "Organisation",
  "Creativity",
  "Empathy",
];
export const skills = [
  "Ability",
  "Drive",
  "Reliability",
  "Teamwork",
  "Resilience",
];
export const meters = ["Energy", "Happiness", "Focus", "Motivation", "Stress"];
export const money = (v: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(v);
const cash = (n: number) => Math.round(n * 100) / 100;
export const valid = (a: number[]) =>
  Array.isArray(a) &&
  a.length === 5 &&
  a.every((v) => Number.isInteger(v) && v >= 5 && v <= 40) &&
  a.reduce((a, b) => a + b) === 100;
export function transfer(
  p: number[],
  to: number,
  x: number,
  locks: number[] = [],
) {
  let a = p.slice();
  if (
    !valid(p) ||
    locks.includes(to) ||
    !Number.isInteger(x) ||
    !Number.isInteger(to) ||
    to < 0 ||
    to > 4
  )
    return a;
  let sign = Math.sign(x - a[to]);
  while (a[to] !== x && a[to] + sign >= 5 && a[to] + sign <= 40) {
    let from = a
      .map((_, i) => i)
      .filter(
        (i) =>
          i !== to &&
          !locks.includes(i) &&
          a[i] - sign >= 5 &&
          a[i] - sign <= 40,
      )
      .sort((i, j) => sign * (a[j] - a[i]))[0];
    if (from === undefined) break;
    a[from] -= sign;
    a[to] += sign;
  }
  return a;
}
export const people = roster.candidates;
export const care = [
  ["Tea and a breather", 5, "+1 Energy"],
  ["Have a proper chat", 0, "−1 Stress · −1 Focus · trust"],
  ["Recognise good work", 50, "Voucher · +1 Happiness · +1 Motivation"],
  ["Team lunch", 25, "+2 Happiness each · per person"],
  ["Motivational talk", 0, "+2 Motivation each if rested"],
  ["Spot bonus", 250, "+3 Motivation"],
  ["Holiday", 0, "7 days away · +35 Energy & Focus · −25 Stress"],
  ["Pay rise", 0, "+5% salary · +6 Happiness"],
] as const;
export const packages = [
  [
    "General contractor",
    32000,
    "Kettlebridge Expo",
    "Oakspan Exhibits",
    "Pier Assembly",
  ],
  ["Signage", 6500, "Flag & Chalk", "Aisle Nine", "Quay Graphics"],
  ["Security", 9500, "Westbell Guards", "Gatepath", "Bramble Watch"],
  ["Event staff", 8500, "Pennant Hosts", "Amber Badge", "Harbour Hosts"],
  ["Cleaning", 7500, "Bell & Broom", "Tidy Aisle", "Clearwake"],
  ["Audio & video", 11000, "Crownbeck", "Mainline Stage", "Jetty AV"],
] as const;
export const bids = [
  "Single shift · 18% delay risk",
  "Relief crew · 8% delay risk",
  "Overtime included · 3% delay risk",
];
export function quote(i: number, q: number) {
  return Math.round(packages[i][1] * [0.82, 1, 1.28][q]);
}
export const activities = [
  ["Buyer breakfast", 3400, 0, 430, 5],
  ["Networking reception", 4600, 0, 590, 4],
  ["Live demo theatre", 4500, 0, 820, 4],
  ["Speaker workshops", 2300, 0, 490, 3],
  ["Digital campaign", 3000, 0, 970, 1],
  ["Badge partner", 3500, 16000, 0, -1],
  ["Theatre naming rights", 11000, 35000, 0, -2],
  ["Hosted meetings", 4200, 14500, 270, 3],
  ["Premium show guide", 1800, 8900, 0, 1],
] as const;
export const upgrades = [
  ["Quiet room", 2500, "Reduce weekly focus loss by 2"],
  ["Better break area", 1800, "+2 Happiness now · save 1 Energy weekly"],
  ["Team coffee bar", 950, "+1 team Motivation weekly"],
] as const;
export function character(i: number) {
  const c = people[i];
  return {
    id: i,
    name: c?.name || "Alex Reed",
    profile: c ? Object.values(c.attributes) : [20, 20, 20, 20, 20],
    pay: c?.annualGBP || 0,
    look:
      i === -1
        ? [0, 3, 0, 0, 0, 0, 0, 0, 0, 0]
        : [i % 2 ? 1 : 0, (i + 2) % 6, Math.abs(i) % 5, 0, 0, 0, 0, 0, 0, 0],
    custom: false,
    community: 0,
    job: "",
    specialties: "",
    face: "",
    levels: [79, 72, 81, 73, 21],
    away: 0,
    reason: "",
    cover: false,
    pending: -1,
    cool: 0,
    raised: 0,
    trust: 0,
    notice: 0,
  };
}
export type Person = ReturnType<typeof character>;
export type Slot = {
  booking?: string;
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rate: number;
  kind: number;
  status: "draft" | "available" | "held" | "sold" | "paid";
  price: number;
  firm: string;
  expires: number;
};
export const dimensions = (size: number) => 32 + size * 16;
export const kinds = [
  "Shell scheme",
  "Space only",
  "Premium",
  "Stage",
  "Café",
  "Meetings",
];
export function fits(a: Slot, list: Slot[], size: number) {
  return (
    [a.x, a.y, a.w, a.h].every(Number.isInteger) &&
    Number.isInteger(a.kind) &&
    a.kind >= 0 &&
    a.kind < 6 &&
    a.w >= 2 &&
    a.h >= 2 &&
    a.w <= 12 &&
    a.h <= 12 &&
    a.x >= 4 &&
    a.y >= 4 &&
    a.x + a.w <= dimensions(size) &&
    a.y + a.h <= dimensions(size) &&
    a.x % 16 >= 4 &&
    a.y % 16 >= 4 &&
    (a.x % 16) + a.w <= 16 &&
    (a.y % 16) + a.h <= 16 &&
    a.rate > 0 &&
    a.rate <= 5000 &&
    Number.isInteger(a.rate) &&
    list.every(
      (b) =>
        a.id === b.id ||
        a.x >= b.x + b.w ||
        a.x + a.w <= b.x ||
        a.y >= b.y + b.h ||
        a.y + a.h <= b.y,
    )
  );
}
export function layout(size = 1, rate = 350) {
  let lots: Slot[] = [];
  for (let y = 4; y < dimensions(size); y += 16)
    for (let x = 4; x < dimensions(size); x += 16)
      for (let i = 0; i < 6; i++) {
        let id = lots.length + 1,
          kind = id === 4 ? 3 : id === 32 ? 4 : id === 51 ? 5 : 0;
        lots.push({
          id,
          x: x + (i % 2) * 6,
          y: y + Math.floor(i / 2) * 4,
          w: 6,
          h: 4,
          kind,
          rate,
          status: "available",
          price: 0,
          firm: "",
          expires: 0,
        });
      }
  return lots;
}
export const phases = [
  "Planning",
  "Build-up",
  "Show open",
  "Breakdown",
  "Results",
];
export type Receipt = {
  key: string;
  label: string;
  value: number;
  paid: number;
};
export type RecordYear = {
  season: string;
  profit: number;
  visits: number;
  sold: number;
};
export function freshCareer(pro = false, seed = 123) {
  return {
    version: 31,
    practice: false,
    sales: Sales.freshSales(seed),
    ops: Ops.freshOps(seed),
    incidents: Events.freshIncidents(),
    peopleState: P.newPeople(seed),
    storyID: 0,
    timeline: [] as Update[],
    movements: [] as Movement[],
    lastMark: null as { balance: number; forecast: number; id: number } | null,
    caseCount: 0,
    notices: [] as string[],
    scheduleSeed: (seed ^ 0x34a81d) >>> 0,
    dailyOpen: null as {
      forecast: number;
      staff: number;
      exhibitors: number;
      movements: number;
      won: number;
      lost: number;
      discounts: number;
      variance: number;
    } | null,

    reports: [] as DayReport[],
    adBudget: 800,
    adSpent: 0,
    dayStart: {
      revenue: 0,
      costs: 0,
      balance: pro ? 750000 : 500000,
      sold: 0,
      visitors: 0,
      registrations: 0,
    },
    seed,
    step: 0,
    ceo: character(-1),
    staff: people.map((_, i) => character(i)),
    team: [] as number[],
    name: "Wave Expo",
    format: 0,
    hall: 0,
    theme: 0,
    date: "2027-04-15",
    days: 2,
    year: 2027,
    spring: true,
    planning: 5,
    phase: 0,
    day: 1,
    hour: 9,
    seconds: 0,
    elapsed: 0,
    clock: 0,
    capital: pro ? 750000 : 500000,
    size: 1,
    plan: layout(),
    rate: 350,
    seq: 55,
    offers: 0,
    booked: [] as number[],
    programme: [] as number[],
    office: [] as number[],
    ledger: [] as Receipt[],
    outcomes: [] as string[],
    history: [] as RecordYear[],
    feed: [] as string[],
    call: "",
    who: -1,
    target: 0,
    shown: false,
    visitors: 0,
    registrations: 0,
    reputation: 52,
    quality: 65,
    heat: 0,
    opening: 0,
    standView: 0,
    brand: "#ff2069",
    logo: "",
    ticket: 12,
    inspection: false,
    lastWork: 0,
    earned: 0,
    paused: true,
  };
}
export type Career = ReturnType<typeof freshCareer>;
export const season = (g: Career) =>
  (g.spring ? "Spring " : "Autumn ") + g.year;
export const sold = (g: Career) => g.plan.filter((s) => s.firm);
export const available = (g: Career) =>
  g.plan.filter((s) => s.kind < 3 && s.status === "available");
export const price = (s: Slot) =>
  s.w * s.h * s.rate + (s.kind === 2 ? 1800 : 0);
export const cost = (s: Slot) => (s.kind === 0 ? 520 : s.kind === 2 ? 1250 : 0);
export const team = (g: Career) => g.team.map((i) => g.staff[i]);
export const dept = (p: Person) => Math.floor(p.id / 6);
export const count = (g: Career, d: number) =>
  team(g).filter((p) => dept(p) === d).length;
export const weeksalary = (g: Career) =>
  cash((68000 + team(g).reduce((a, p) => a + p.pay, 0)) / 52);
export const daily = (g: Career) => cash((weeksalary(g) * 1.17 + 1650) / 7);
export const lease = (g: Career) => 45000 + g.hall * 750 + g.size * 18500;
export function totals(g: Career) {
  let revenue = 0,
    expenses = 0,
    balance = g.capital;
  for (let a of g.ledger) {
    balance += a.paid;
    if (a.value >= 0) revenue += a.value;
    else expenses -= a.value;
  }
  let future =
    g.phase === 4
      ? 0
      : Math.max(
          0,
          ([g.planning + g.days + 4, g.days + 4, g.days + 1, 1][g.phase] || 0) -
            g.day +
            1,
        ) * daily(g);
  const floor = g.practice ? 0 : Sales.salesForecast(g);
  const daysLeft = Math.max(
    0,
    ([g.planning + g.days + 4, g.days + 4, g.days + 1, 1, 0][g.phase] || 0) -
      g.day +
      1,
  );
  const agency = team(g)
    .filter((p) => p.cover)
    .reduce((v, p) => v + Math.min(daysLeft, Math.ceil(p.away / 24)) * 180, 0);
  const turnout = Math.max(
    0,
    Math.min(
      1,
      0.32 + g.quality * 0.005 + capacity(g, 1) * 0.04 + g.heat * 0.002,
    ),
  );
  const remaining =
    g.phase < 2
      ? 1
      : g.phase === 2
        ? Math.max(
            0,
            (g.days -
              g.day +
              1 -
              Math.min(8, g.hour >= 9 ? g.hour - 9 : 8) / 8) /
              g.days,
          )
        : 0;
  const tickets =
    g.phase === 4
      ? 0
      : Math.round(
          g.visitors +
            Math.max(
              0,
              g.registrations * turnout * remaining - g.incidents.queueLoss,
            ),
        ) * g.ticket;
  const advertising = g.phase
    ? 0
    : Math.max(0, g.planning - g.day) * g.adBudget +
      Math.max(0, g.adBudget - g.adSpent);
  let services = g.practice
    ? g.booked.length
      ? 0
      : 75000
    : Ops.opsAllowance(g);
  return {
    floor,
    tickets,
    future: cash(future),
    agency,
    advertising,
    services: g.phase === 4 ? 0 : services,
    revenue: cash(revenue),
    costs: cash(expenses),
    balance: cash(balance),
    profit: cash(revenue - expenses),
    forecast: cash(
      revenue -
        expenses +
        floor +
        tickets -
        future -
        agency -
        advertising -
        (g.phase === 4 ? 0 : services),
    ),
  };
}
function random(g: Career) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}

export type Movement = {
  key: string;
  reason: string;
  amount: number;
  day: number;
  hour: number;
  minute: number;
};
export type Update = {
  id: number;
  time: string;
  owner: number;
  msg: string;
  cash: number;
  forecast: number;
};
function timeStamp(g: Career) {
  return {
    day: tradingDay(g),
    hour: g.hour + Math.floor(g.seconds / 150),
    minute: Math.floor((g.seconds % 150) / 2.5),
  };
}
function recordCash(g: Career, key: string, reason: string, amount: number) {
  if (amount)
    g.movements.push({ key, reason, amount: cash(amount), ...timeStamp(g) });
}
// Only changes to the paid column move money. Contract revisions and
// collection of an existing balance never create a second sale.
export function settle(
  g: Career,
  row: Receipt,
  newPaid: number,
  reason: string,
) {
  const paid = cash(newPaid);
  recordCash(g, row.key, reason, paid - row.paid);
  row.paid = paid;
}
export function post(
  g: Career,
  key: string,
  label: string,
  value: number,
  paid = value,
) {
  if (g.ledger.some((r) => r.key === key)) return false;
  g.ledger.push({ key, label, value: cash(value), paid: cash(paid) });
  recordCash(g, key, label, paid);
  return true;
}
export function log(g: Career, msg: string, owner = -1) {
  g.feed = [msg, ...g.feed].slice(0, 35);
  if (g.practice) return;
  const { day, hour, minute } = timeStamp(g);
  g.timeline.unshift({
    id: ++g.storyID,
    time:
      "D" +
      day +
      " · " +
      String(hour).padStart(2, "0") +
      ":" +
      String(minute).padStart(2, "0"),
    msg,
    owner,
    cash: 0,
    forecast: 0,
  });
  if (g.timeline.length > 160) g.timeline.length = 160;
  if (g.lastMark) stampChanges(g);
}
export function stampChanges(g: Career, reason = "Market update") {
  if (g.step !== 6 || g.practice) return;
  const { balance, forecast } = totals(g);
  const prev = g.lastMark;
  if (prev) {
    const flow = cash(balance - prev.balance),
      delta = cash(forecast - prev.forecast);
    if ((flow || delta) && prev.id === g.storyID) {
      log(g, reason);
      return;
    }
    const current = g.timeline[0];
    if (current && g.storyID > prev.id) {
      current.cash = flow;
      current.forecast = delta;
    }
  }
  g.lastMark = { balance, forecast, id: g.storyID };
}
function bookingRow(g: Career, s: Slot) {
  if (s.booking) return g.ledger.find((r) => r.key === s.booking);
  // Older careers only linked by the displayed name. Resolve once on migration.
  const prefix = s.firm + " · S" + s.id;
  return g.ledger
    .slice()
    .reverse()
    .find((r) => r.label === prefix || r.label === prefix + " · revised");
}

export function hire(g: Career, id: number, offer = 1) {
  if (
    !g.staff[id] ||
    g.phase === 4 ||
    g.team.includes(id) ||
    count(g, Math.floor(id / 6)) >= 3 ||
    g.staff[id].notice > 0 ||
    ![1, 0.95, 1.05].includes(offer)
  )
    return false;
  let p = g.staff[id];
  if (offer < 1 && p.profile[1] > g.ceo.profile[1]) {
    log(g, p.name + " turned down the offer.");
    return false;
  }
  p.pay = Math.round((g.step < 6 ? people[id].annualGBP : p.pay) * offer);
  if (offer !== 1) adjust(p, 1, offer < 1 ? -6 : 5);
  g.team.push(id);
  if (g.step >= 6) {
    p.away = 21 * 24;
    p.reason = "Notice period";
    log(g, p.name + " starts in three weeks.");
  }
  return true;
}
export function release(g: Career, id: number) {
  let p = g.staff[id];
  if (
    !p ||
    !g.team.includes(id) ||
    p.away ||
    (g.step === 6 && g.call === "person")
  )
    return false;
  g.team = g.team.filter((n) => n !== id);
  if (g.step < 6) {
    p.pay = people[id].annualGBP;
    p.levels = character(id).levels;
  }
  if (g.step >= 6) {
    P.depart(g, id);
    p.notice = 24 * 7;
    p.pending = -1;
    p.cover = false;
    log(g, p.name + " left the team.");
  }
  return true;
}
export function adjust(p: Person, i: number, delta: number) {
  let ceiling = p.levels.some((v, j) => j !== i && v === 100) ? 99 : 100;
  p.levels[i] = Math.min(ceiling, Math.max(0, p.levels[i] + delta));
}
export function capacity(g: Career, d: number) {
  return (
    team(g)
      .filter((p) => dept(p) === d)
      .reduce((v, p) => {
        let [skill, drive, rel, help, res] = p.profile;
        let output =
          (skill * 2 + drive + rel * 0.65 + help * 0.5 + res * 0.25) / 90;
        let condition = readiness(p) / 80;
        return (
          v +
          output *
            (g.practice ? Math.max(0.15, condition) : P.availability(g, p))
        );
      }, 0) *
    (1 + (g.ceo.profile[0] - 20) / 180)
  );
}
function carePlan(g: Career, id: number, i: number) {
  const p = g.staff[id];
  if (
    !p ||
    !g.team.includes(id) ||
    !care[i] ||
    !Number.isInteger(i) ||
    g.step !== 6 ||
    g.phase > 3 ||
    p.pending >= 0 ||
    p.cool > 0 ||
    p.away ||
    (i === 7 && p.raised > 0)
  )
    return;
  const list = [3, 4].includes(i) ? team(g).filter((m) => !m.away) : [p];
  if (
    list.some(
      (m) =>
        m.pending >= 0 || m.cool > 0 || g.peopleState.roster[m.id]?.busy > 0,
    )
  )
    return;
  const amount = care[i][1] * list.length;
  if (amount && amount > totals(g).balance) return;
  return { list, amount, p };
}
export function canAct(g: Career, id: number, i: number) {
  return !!carePlan(g, id, i);
}
export function action(g: Career, id: number, i: number) {
  const plan = carePlan(g, id, i);
  if (!plan) return false;
  const { list, amount, p } = plan;
  const label = i === 2 ? p.name + " · Recognition voucher" : care[i][0];
  if (!post(g, "care" + g.elapsed + "-" + id, label, -amount)) return false;
  for (let m of list) {
    m.pending = i;
    m.cool = 1;
  }
  log(
    g,
    p.name +
      " · " +
      care[i][0] +
      " booked for the next working hour." +
      (amount ? " Paid " + money(amount) + "." : ""),
    id,
  );
  return true;
}
export function cover(g: Career, id: number) {
  let p = g.staff[id];
  if (!p || !p.away || p.cover || !g.team.includes(id)) return;
  p.cover = true;
  log(g, p.name + " · Agency cover booked for £180 per day.", p.id);
}
export function buy(g: Career, k: number, pro: boolean, office = false) {
  let list = office ? g.office : g.programme;
  if (
    list.includes(k) ||
    g.phase !== 0 ||
    !Number.isInteger(k) ||
    k < 0 ||
    k >= (office ? upgrades.length : activities.length) ||
    (!office && k >= 5 && !pro)
  )
    return false;
  let item = office ? upgrades[k] : activities[k];
  if (totals(g).balance < item[1]) return false;
  post(g, (office ? "office" : "programme") + k, item[0], -item[1]);
  list.push(k);
  if (office) {
    if (k === 1) team(g).forEach((p) => adjust(p, 1, 2));
  } else {
    let [name, , fee, regs, boost] = activities[k];
    if (fee)
      post(
        g,
        "deal" + k,
        name + " · agreement",
        fee,
        g.practice ? fee : fee * 0.3,
      );
    g.registrations += Math.round(
      regs *
        (0.72 + 0.15 * capacity(g, k < 2 ? 2 : 3) + g.ceo.profile[3] / 130),
    );
    g.quality += boost;
  }
  log(
    g,
    item[0] +
      " confirmed." +
      (!office && activities[k][2] && !g.practice
        ? " " +
          money(activities[k][2] * 0.3) +
          " deposit received · " +
          money(activities[k][2] * 0.7) +
          " due at close."
        : ""),
  );
  return true;
}
export function contract(g: Career, picks: number[]): boolean {
  if (!g.practice) return Ops.contractOps(g, picks);
  if (
    g.booked.length ||
    g.phase !== 0 ||
    picks.length !== 6 ||
    !picks.every((q) => [0, 1, 2].includes(q))
  )
    return false;
  g.booked = picks.slice();
  picks.forEach((v, i) =>
    post(
      g,
      "bid" + i,
      packages[i][2 + v] + " · " + packages[i][0],
      -quote(i, v),
      -quote(i, v) * 0.3,
    ),
  );
  g.quality += picks.reduce((n, x) => n + x - 1, 0);
  log(g, "Six contracts signed. 30% deposits paid.");
  return true;
}
export function expand(g: Career) {
  return Events.leaseZone(g);
}
export function book(
  g: Career,
  s: Slot,
  discount = 1,
  owner = -1,
  firm = "",
  credit = false,
) {
  if (s.firm || s.kind >= 3 || !["available", "held"].includes(s.status))
    return;
  let key = "stand" + s.id + "-" + g.offers++,
    value = cash(price(s) * discount);
  s.status = "sold";
  s.booking = key;
  s.firm = firm || exhibitorName(g.offers + g.year * 13, 0);
  s.price = value;
  post(g, key, s.firm + " · S" + s.id, value, credit ? 0 : value * 0.3);
  if (cost(s)) post(g, key + "fit", "Stand S" + s.id + " · fitting", -cost(s));
  g.standView = s.id;
  log(
    g,
    (owner >= 0
      ? g.staff[owner].name + " sold S" + s.id + " to " + s.firm
      : s.firm + " booked S" + s.id) +
      " · " +
      money(value) +
      (credit ? " · on credit" : " · " + money(cash(value * 0.3)) + " deposit"),
    owner,
  );
}
export function quoteBuyer(g: Career, id: number) {
  if (!g.practice) {
    Sales.requestFollowUp(g, id);
    return;
  }
  let s = g.plan.find((p) => p.id === id);
  if (
    !s ||
    s.kind >= 3 ||
    g.phase ||
    g.call ||
    s.status !== "available" ||
    !capacity(g, 0)
  )
    return;
  if (s.rate > 400 + g.ceo.profile[1] * 2) {
    log(g, "S" + s.id + " declined. The buyer needs a lower rate per m².");
    return;
  }
  s.status = "held";
  s.expires = g.elapsed + 2;
  g.target = id;
  g.call = "corner";
  g.standView = id;
}
export function launch(g: Career) {
  if (g.step !== 5 || !g.team.length || !g.name.trim() || g.ledger.length)
    return;
  g.step = 6;
  g.paused = false;
  post(g, "lease", halls[g.hall] + " · lease", -lease(g), -lease(g) * 0.4);
  post(g, "insurance", "Insurance and permits", -4500);
  g.registrations = 1800 + Math.round(g.reputation * 17);
  if (!g.history.length) {
    g.plan = layout(g.size, g.rate);
    g.seq = g.plan.length + 1;
    for (let s of available(g).slice(1, 9))
      book(g, s, Math.min(1, 350 / s.rate));
  }
  for (let s of sold(g))
    if (g.history.length) {
      s.booking = "renew" + s.id;
      post(g, s.booking, s.firm + " · S" + s.id, s.price, s.price * 0.3);
      if (cost(s))
        post(g, s.booking + "fit", "Stand S" + s.id + " · fitting", -cost(s));
    }
  g.standView = 0;
  log(
    g,
    "Julie · The floor is ready. Sales can quote for any available stand.",
  );
  const first = available(g)[0];
  if (g.practice) {
    if (first) quoteBuyer(g, first.id);
    return;
  }
  g.notices.push("breakfast");
  P.startDay(g);
  g.dailyOpen = openingSnapshot(g);
  g.dailyOpen.movements = 0;
  stampChanges(g);
}

type Option = [
  label: string,
  cost: number,
  quality: number,
  registrations?: number,
];
export type Call = [
  department: number,
  title: string,
  brief: string,
  options: Option[],
];
export function questions(g: Career): Record<string, Call> {
  const s = g.plan.find((s) => s.id === g.target),
    v = s ? price(s) : 0,
    p = g.staff[g.who],
    name = p?.name || "the team";
  return {
    ...P.peopleQuestions(g),
    ...(g.call === "incident" ? { incident: Events.incidentQuestion(g)! } : {}),
    ...(g.call === "ops" ? { ops: Ops.opsQuestion(g) } : {}),
    ...(g.call === "salesOffer" ? { salesOffer: Sales.salesQuestion(g)! } : {}),
    corner: [
      0,
      "The corner deal",
      "The buyer wants " +
        money(v * 0.1) +
        " off S" +
        g.target +
        ". Shall I take the deal or push for full price?",
      [
        ["Close at 90% · " + money(cash(v * 0.9)), 0, 0],
        ["Hold firm · risk losing the buyer", 0, 0],
        ["Release it back to Sales", 0, 0],
      ],
    ],
    breakfast: [
      2,
      "Bring in the buyers",
      "I can get purchasing directors in before the crowds. Do we host them or put the budget into registrations?",
      [
        ["Host breakfast · £800/day ads", 3400, 5, 430],
        ["Run a campaign · £1,600/day ads", 3000, 1, 970],
        ["Use our mailing list · stop ads", 0, 0, 140],
      ],
    ],
    stage: [
      3,
      "Who takes the stage?",
      "We have a gap in the programme. Our exhibitors want product time. Visitors want independent advice.",
      [
        ["Bring in an expert", 3800, 5, 700],
        ["Run product demos", 1200, 2, 320],
        ["Let the team host a panel", 0, 1, 120],
      ],
    ],
    bids: [
      1,
      "Lock in the crew",
      "I need approval on six suppliers. Shall I secure relief crews or risk single shifts? You can compare individual bids in Suppliers.",
      [
        ["Book relief crews", 0, 0],
        ["Use single shifts", 0, 0],
        ["Include overtime", 0, 0],
      ],
    ],
    withdrawal: [
      0,
      "A stand just went quiet",
      (s?.firm || "An exhibitor") +
        " pulled out of S" +
        g.target +
        ". They’ve paid a deposit. Do we refund it or enforce the terms?",
      [
        ["Refund and relist", 0, 4],
        ["Keep the 30% deposit", 0, -3],
        ["Offer a half-price rescue deal", 0, 1],
      ],
    ],
    sick: [
      1,
      "I’m off sick",
      "I need three days to recover. The contractor briefing is tomorrow. Can we bring in cover or ask the team to share the work?",
      [
        ["Book cover · £180 a day", 0, 2],
        ["Share the work · +6 team stress", 0, -1],
        ["Postpone the briefing", 0, -3, -90],
      ],
    ],
    overload: [
      3,
      "I’m running on empty",
      "Two speakers changed their slides and I’ve worked late all week. Can I get some help before the rehearsal?",
      [
        ["Bring in a producer · +12 energy", 850, 4, 150],
        ["Drop one session · −10 stress", 0, -2, -210],
        ["Keep the schedule · +12 stress", 0, -4],
      ],
    ],
    pay: [
      -1,
      "A better offer",
      "I’ve been offered a better salary. I’d like to stay. Can we talk about a raise?",
      [
        ["Increase base pay by 5%", 0, 1],
        ["Offer a retention bonus", 950, 1],
        ["Decline the request", 0, -1],
      ],
    ],
    leave: [
      -1,
      "Time away",
      name +
        " needs " +
        (p?.reason || "leave") +
        ". We’re still paying their salary. How do we handle the work?",
      [
        ["Book cover · £180 per day", 0, 2],
        ["Share the workload · +6 team stress", 0, -1],
        ["Reduce the scope", 0, -2, -110],
      ],
    ],
    clash: [
      -1,
      "A row over leads",
      "Two colleagues are fighting over credit. A joint call might save the relationship, but they’ll lose time with buyers.",
      [
        ["Mediate the handover", 0, 3],
        ["Split the commission", 650, 2],
        ["Let the lead decide", 0, -2],
      ],
    ],
    dismissal: [
      -1,
      "HR has confirmed a dismissal",
      "After a conduct review, " +
        name +
        " has left. How should we cover the gap?",
      [
        ["Expedite a replacement search", 1200, 2],
        ["Spread the work", 0, -2],
      ],
    ],
    invoice: [
      0,
      "Payment overdue",
      "One buyer has missed the balance deadline. Shall we give them breathing room?",
      [
        ["Offer an instalment plan", 0, 1],
        ["Pay for a collections service", 480, 2],
        ["Write off a portion", 1550, 4],
      ],
    ],
    balcony: [
      2,
      "A second audience",
      "A local trade association wants guest passes. Can we afford to bring them in?",
      [
        ["Add their whole group", 1300, 2, 420],
        ["Invite the buyers only", 510, 3, 120],
        ["Keep capacity in reserve", 0, 0],
      ],
    ],
    speaker: [
      3,
      "Keynote cancelled",
      "Our keynote has lost their voice. I have a remote guest on standby. What do we tell visitors?",
      [
        ["Book the remote guest", 2100, 3],
        ["Promote a panel", 500, 1],
        ["Cancel · pay AV cancellation fee", g.practice ? 0 : 750, -3, -170],
      ],
    ],
    press: [
      2,
      "A late press slot",
      "A trade magazine has offered the cover. Are we paying for the feature?",
      [
        ["Buy the cover", 4100, 2, 1000],
        ["Send a press release", 0, 0, 93],
      ],
    ],
    training: [
      -1,
      "Room to improve",
      "I’d like to lead a panel next time. Could I get some coaching or shadow a colleague?",
      [
        ["Professional coaching", 1500, 4],
        ["Pair them with a colleague", 0, 1],
      ],
    ],
    upgrade: [
      0,
      "An exhibitor wants more",
      "Our biggest account wants a private meeting space. Can we build one nearby?",
      [
        ["Add a meeting suite", 900, 4],
        ["Send them to the café", 0, -1],
      ],
    ],
    freight: [
      1,
      "Freight is stuck",
      "The last truck missed its slot. We need to keep the unload team here or change the build order.",
      [
        ["Pay for an evening shift", 2300, 3],
        ["Reorder the build", 0, -1],
      ],
    ],
    signage: [
      1,
      "A missing turn",
      "The hall map leaves out the back aisle. Shall we reprint the signs?",
      [
        ["Reprint tonight", 1450, 5],
        ["Move two hosts", 0, 0],
        ["Update the digital guide", 420, 2],
      ],
    ],
    light: [
      1,
      "Theatre lights are out",
      "The AV team found a faulty controller during rehearsal. Do we want the full light show?",
      [
        ["Replace it", 1150, 3],
        ["Use house lighting", 0, -1],
      ],
    ],
    sponsor: [
      -1,
      "Sponsor walkout",
      "Our headline sponsor just pulled out. Doors open in 18 minutes. I can call their biggest rival. We have £42,000 at risk.",
      [
        ["Call the rival brand", 0, -4],
        ["Sell the slot at half price", 0, 1],
        ["Run our own trailer", 0, 6],
      ],
    ],
    queue: [
      1,
      "The queue is growing",
      "Visitors are waiting 25 minutes. I can open two extra desks until lunch.",
      [
        ["Open two desks", 1200, 4, 190],
        ["Move the sales team", 0, 0, 80],
        [
          g.practice
            ? "Wait and review"
            : "Wait · pay queue-related service refunds",
          g.practice ? 0 : 2200,
          -3,
          -220,
        ],
      ],
    ],
    aisle: [
      2,
      "The rear aisle is empty",
      "The back row has fewer leads than we promised. Can we give people a reason to walk there?",
      [
        ["Relocate a demonstration", 830, 4],
        ["Redirect the buyer tour", 0, 2],
        ["Offer stand credits", 1400, 3],
      ],
    ],
    full: [
      3,
      "Standing room only",
      "We’ve reached theatre capacity. I need another way to deliver this session.",
      [
        ["Stream to overflow screens", 1400, 4],
        ["Repeat it after lunch", 760, 2],
        ["Publish the recording later", 0, 0],
      ],
    ],
    renew: [
      0,
      "Next season’s first deal",
      "Exhibitors are asking to reserve their positions. Should we set up a rebooking desk?",
      [
        ["Open the desk", 1300, 5],
        ["Follow up after the show", 0, 0],
      ],
    ],
    damage: [
      1,
      "A damaged partition",
      "The venue has flagged damage. Will you fund the repair or ask for an independent check?",
      [
        ["Authorise the repair", 1800, 2],
        ["Request a survey", 550, 0],
      ],
    ],
    overtime: [
      1,
      "One last load",
      "The last crew needs another hour. We can finish tonight or book a morning collection.",
      [
        ["Approve overtime", 1550, 2],
        ["Book tomorrow morning", 600, -1],
      ],
    ],
    follow: [
      0,
      "The leads are in",
      "Buyers are heading home. Do we pay for a dedicated follow-up before we close the accounts?",
      [
        ["Call every account", 1850, 4],
        ["Send a personal summary", 0, 1],
      ],
    ],
  };
}
export function speaker(g: Career, key = g.call) {
  if (key === "person") return g.staff[P.speakerId(g)];
  if (key === "incident" || key === "salesOffer" || key === "ops")
    return g.staff[g.who];
  if (!g.practice && g.who >= 0 && questions(g)[key]?.[0] >= 0)
    return g.staff[g.who];
  if (["pay", "sick", "training", "overload"].includes(key) && g.staff[g.who])
    return g.staff[g.who];
  let d = questions(g)[key]?.[0],
    pool = team(g).filter((p) => !p.away && dept(p) === d);
  return pool[g.outcomes.length % Math.max(1, pool.length)];
}
export function ask(g: Career, key: string) {
  if (g.call || !key || g.outcomes.includes(key) || g.phase >= 4) return;
  let group = team(g).filter((p) => !p.away && p.pending < 0);
  if (key === "sick" || key === "overload") {
    const target = group.sort((a, b) => a.levels[0] - b.levels[0]);
    const worker =
      target.find((m) => dept(m) === (key === "sick" ? 1 : 3)) || target[0];
    if (!worker) return;
    g.who = worker.id;
    if (key === "sick") {
      worker.away = 72;
      worker.reason = "Sick leave";
    } else {
      adjust(worker, 0, -12);
      adjust(worker, 4, 8);
    }
  }
  if (key === "pay") group = group.filter((m) => !m.raised && m.pending !== 7);
  if (["pay", "leave", "training", "dismissal"].includes(key)) {
    if (!group.length) return;
    const weighted = group.flatMap((m) => {
      const fatigue = (100 - m.levels[0] + m.levels[4]) / 100;
      const risk =
        key === "dismissal"
          ? (40 - m.profile[3]) / 10 + fatigue
          : key === "leave"
            ? (40 - m.profile[2]) / 16 + fatigue
            : key === "pay"
              ? m.profile[1] / 10
              : 1;
      return Array(
        Math.max(1, Math.round(risk - Math.min(1, m.trust / 60))),
      ).fill(m) as Person[];
    });
    let p = weighted[Math.floor(random(g) * weighted.length)];
    g.who = p.id;
    if (key === "leave") {
      let n = Math.floor(random(g) * 4);
      p.away = [3, 14, 42, 90][n] * 24;
      p.reason = [
        "sick leave",
        "two weeks of recovery",
        "six weeks after surgery",
        "parental leave",
      ][n];
    }
    if (key === "dismissal") release(g, p.id);
  }
  if (key === "withdrawal") {
    let stand = sold(g).at(-1);
    if (!stand) return;
    g.target = stand.id;
    g.standView = stand.id;
  }
  g.call = key;
}
export function resolve(g: Career, key: string, n: number) {
  if (
    !key ||
    key !== g.call ||
    !Number.isInteger(n) ||
    n < 0 ||
    !questions(g)[key]?.[3][n]
  )
    return false;
  g.caseCount++;
  if (key === "incident") return Events.resolveIncident(g, n);
  if (key === "person") return P.resolvePeople(g, n);
  if (key === "ops") return Ops.resolveOps(g, n);
  if (key === "salesOffer") return Sales.salesResolve(g, n);
  let item = questions(g)[key],
    opt = item?.[3][n];
  if (!opt) return false;
  let [label, c, q, regs = 0] = opt;
  if (c > 0)
    post(g, "decision" + key + "-" + g.elapsed, item[1] + " · " + label, -c);
  g.registrations = Math.max(0, g.registrations + regs);
  g.quality += q;
  const morale: Record<string, number[]> = {
    sick: [3, -3, -1],
    overload: [4, 0, -5],
    bids: [1, -4, 3],
    breakfast: [1, -1, -2],
    queue: [3, -4, -3],
    sponsor: [-3, 1, 3],
    training: [4, 1],
    clash: [3, 2, -4],
    freight: [2, -2],
    overtime: [-3, 2],
    pay: [2, 1, -2],
    leave: [3, -3, 0],
  };
  for (const worker of team(g)) adjust(worker, 1, morale[key]?.[n] ?? 0);

  let p = g.staff[g.who],
    s = g.plan.find((v) => v.id === g.target);
  let result =
    label +
    (c ? " · " + money(-c) : "") +
    (q ? " · " + (q > 0 ? "+" : "") + q + " show quality" : "");
  if (key === "corner" && s) {
    if (
      n === 0 ||
      (n === 1 &&
        random(g) < 0.35 + g.ceo.profile[1] / 100 + capacity(g, 0) * 0.07)
    ) {
      book(g, s, n === 0 ? 0.9 : 1);
      result = g.feed[0];
    } else {
      s.status = "available";
      result = "S" + g.target + " is back on sale.";
    }
  }
  if (key === "bids") {
    contract(g, Array(6).fill([1, 0, 2][n]));
    result = g.feed[0];
  }
  if (key === "withdrawal" && s) {
    const sale = bookingRow(g, s);
    if (sale) {
      let left = cash(s.price * [0, 0.3, 0.5][n]);
      sale.value = left;
      settle(g, sale, Math.min(sale.paid, left), "Refund · S" + s.id);
      sale.label += " · revised";
      s.price = left;
    }
    if (n !== 2) {
      delete s.booking;
      s.firm = "";
      s.status = "available";
      s.price = 0;
    }
  }
  if (key === "pay" && p) {
    if (n === 0 && !p.raised) {
      p.pay = Math.round(p.pay * 1.05);
      p.raised = g.elapsed + 1;
    }
    adjust(p, 1, [10, 5, -12][n]);
  }
  if (key === "overload" && p) {
    adjust(p, 0, [12, 6, -8][n]);
    adjust(p, 4, [-8, -10, 12][n]);
    result = p.name + " · " + label + (c ? " · " + money(-c) : "");
  }
  if ((key === "leave" || key === "sick") && p) {
    if (n === 0) {
      cover(g, p.id);
      result = p.name + " · cover arranged at £180 a day.";
    } else if (n === 1)
      team(g)
        .filter((v) => !v.away)
        .forEach((v) => adjust(v, 4, 6));
  }
  if (key === "sponsor") {
    let value = [42000, 21000, 0][n];
    post(g, "emergency", "Opening slot", value);
    g.earned = value;
    result =
      [
        "The rival signed. A regular exhibitor wants to discuss exclusivity.",
        "A marina brought ten buyers to the breakfast.",
        "Small stands get the big screen. Footfall is moving their way.",
      ][n] +
      " · " +
      money(value);
  }
  if (key === "breakfast") {
    g.adBudget = [800, 1600, 0][n];
    result += " · Marketing " + money(g.adBudget) + "/day";
  }
  if (key === "clash") team(g).forEach((m) => adjust(m, 4, n === 2 ? 5 : -3));
  if (key === "training" && p) adjust(p, 3, n ? 4 : 9);
  if (key === "aisle") g.heat += n === 0 ? 10 : 4;
  if (key === "renew") g.heat += n === 0 ? 7 : 1;
  if (key === "dismissal" && !n) {
    let r = g.staff.find(
      (v) => dept(v) === dept(p) && !v.notice && !g.team.includes(v.id),
    );
    if (r && hire(g, r.id)) r.away = 48;
  }
  if (key === "pay" && p)
    result = p.name + " · " + label + " · Happiness " + ["+10", "+5", "−12"][n];
  if (key === "training" && p)
    result = p.name + " · Motivation +" + (n ? 4 : 9);
  if (!g.outcomes.includes(key)) g.outcomes.push(key);
  g.call = "";
  const author = g.who;
  g.who = -1;
  log(g, result, author);
  return true;
}

// Only the clock may introduce new concerns. The desk reads the inbox.
function scheduleDraw(g: Career) {
  g.scheduleSeed = (Math.imul(1664525, g.scheduleSeed) + 1013904223) >>> 0;
  return g.scheduleSeed / 4294967296;
}
function allowStory(g: Career, key: string) {
  const need = key === "withdrawal" || key === "invoice" || key === "upgrade";
  return (
    !g.outcomes.includes(key) &&
    (!need || sold(g).length > 0) &&
    [
      [
        "breakfast",
        "stage",
        "withdrawal",
        "upgrade",
        "press",
        "speaker",
        "invoice",
        "balcony",
      ],
      [],
      ["queue", "aisle", "full", "renew"],
      ["follow"],
    ][g.phase]?.includes(key)
  );
}
function proposal(g: Career) {
  const open = g.notices.filter((k) => allowStory(g, k));
  return open[0];
}
function scheduleBusiness(g: Career, work: boolean) {
  if (!work || g.phase >= 4) return;
  const slot = g.hour;
  if (slot !== 11 && slot !== 15) return;
  const chance =
    g.phase === 2 ? 0.52 : g.phase === 3 ? 0.3 : g.planning > 5 ? 0.075 : 0.39;
  if (scheduleDraw(g) > chance) return;
  const candidates = (
    g.phase === 0
      ? [
          "withdrawal",
          "stage",
          "upgrade",
          "press",
          "speaker",
          "invoice",
          "balcony",
        ]
      : g.phase === 2
        ? ["queue", "aisle", "full", "renew"]
        : ["follow"]
  ).filter((k) => allowStory(g, k) && !g.notices.includes(k));
  if (!candidates.length) return;
  const k = candidates[Math.floor(scheduleDraw(g) * candidates.length)];
  g.notices.push(k);
  if (!g.call && ["withdrawal", "speaker", "queue", "full"].includes(k)) {
    showProposal(g, k);
  } else log(g, "Julie · " + questions(g)[k][1] + " is ready to discuss.");
}
function showProposal(g: Career, k: string) {
  if (!allowStory(g, k) || g.call) return;
  g.notices = g.notices.filter((x) => x !== k);
  ask(g, k);
  const d = questions(g)[k][0];
  g.who =
    team(g).find((p) => dept(p) === d && !p.away && p.pending < 0)?.id ?? -1;
}
export function topic(g: Career) {
  if (g.call || g.step !== 6 || g.phase >= 4) return;
  return proposal(g);
}
export function nextTopic(g: Career) {
  if (g.call || g.step !== 6 || g.phase >= 4) return;
  Ops.openOps(g);
  if (!g.call) P.nextPerson(g);
  if (!g.call) {
    const k = topic(g);
    if (k) showProposal(g, k);
  }
}

export function closeDay(g: Career) {
  const stamp = "d" + g.elapsed + "-";
  let staff = team(g)
    .filter((p) => p.reason !== "Notice period")
    .reduce((v, p) => v + p.pay, 0);
  for (let [k, v] of [
    ["Julie Bennett · Event Director", 68000 / 364],
    ["Staff wages", staff / 364],
    ["Pensions & employer costs", (0.17 * (68000 + staff)) / 364],
    ["Office rent", 150],
    ["Software, utilities & travel", 1650 / 7 - 150],
  ] as const)
    if (v) post(g, stamp + k, k, -v);
  team(g)
    .filter((p) => !p.away)
    .forEach((p) => {
      adjust(p, 0, 3);
      adjust(p, 4, -1);
    });
  g.day++;
  if (g.day <= [g.planning, 3, g.days, 1][g.phase]) return;
  if (g.phase === 0) {
    if (!g.booked.length) Ops.finaliseOps(g);
    Sales.closeSales(g);
    for (let s of sold(g)) {
      s.status = "paid";
      const r = bookingRow(g, s);
      if (r) settle(g, r, r.value, "Balance · " + s.firm + " · S" + s.id);
    }
    g.plan.forEach((s) => {
      if (s.status === "held") s.status = "available";
    });
  }
  g.phase++;
  g.day = 1;
  g.notices = [];
  if (g.phase === 2) {
    g.call = "film";
    g.shown = false;
  }

  if (g.phase === 4) {
    post(g, "tickets", "Admission and guest packages", g.visitors * g.ticket);
    for (let r of g.ledger)
      if (r.paid !== r.value) settle(g, r, r.value, "Settlement · " + r.label);
    g.reputation = Math.max(
      5,
      Math.min(
        99,
        Math.round(g.reputation + (satisfaction(g).exhibitors - 70) / 3),
      ),
    );
    g.history.push({
      season: season(g),
      visits: g.visitors,
      sold: sold(g).length,
      profit: totals(g).profit,
    });
    g.paused = true;
  }
}
export function showtime(g: Career) {
  if (g.call === "film") {
    g.call = "sponsor";
    g.shown = true;
  }
}

function hour(g: Career) {
  const work =
    g.hour >= 9 &&
    g.hour < 17 &&
    (g.phase > 0 || (g.day % 7 !== 6 && g.day % 7 !== 0));
  if (g.phase === 0 && work) {
    // Process the closing sales calls against the outgoing shift and timestamp them at its end.
    g.seconds = 150;
    Sales.salesHour(g);
    g.seconds = 0;
  }
  g.elapsed++;
  g.hour = (g.hour + 1) % 24;
  if (work) g.lastWork++;
  P.workHour(g, work);
  if (g.phase === 2 && work) {
    const demand = Math.round(
      g.registrations *
        Math.min(
          1,
          0.32 + g.quality * 0.005 + capacity(g, 1) * 0.04 + g.heat * 0.002,
        ),
    );
    const arrivals = Math.max(0, Math.round(demand / (8 * g.days)));
    const missed = Math.min(arrivals, g.incidents.queueLoss);
    g.incidents.queueLoss -= missed;
    const visitors = arrivals - missed;
    g.visitors += visitors;
    log(
      g,
      visitors +
        " new visitors · " +
        g.visitors +
        " through the doors." +
        (missed ? " " + missed + " lost in the registration delay." : ""),
      workerOnDuty(g, 1),
    );
  }
  if (g.hour === 9) finishDay(g);
  if (g.phase === 4) return;
  if (g.hour >= 9 && g.hour < 17 && g.call !== "film") {
    Events.followups(g);
    Ops.opsTick(g);
    if (!g.call) Ops.openOps(g);
    Events.reviewIncidents(g);
  }
  P.peopleTick(g, work);
  scheduleBusiness(g, work);
  if (work || g.hour === 9)
    stampChanges(
      g,
      "One hour closer to opening · remaining demand and staffing revised.",
    );
}
function workerOnDuty(g: Career, deptId: number) {
  return (
    team(g).find(
      (p) => dept(p) === deptId && !p.away && P.availability(g, p) > 0,
    )?.id ?? -1
  );
}

export function advance(g: Career, seconds: number, pro: boolean, skip = 0) {
  if (
    g.step !== 6 ||
    g.phase >= 4 ||
    g.call ||
    !Number.isFinite(seconds) ||
    seconds < 0 ||
    (!pro && skip)
  )
    return;
  let phase = g.phase;
  if (!skip && (g.hour >= 17 || g.hour < 9)) {
    for (
      let n = 0;
      n < 16 && (g.hour >= 17 || g.hour < 9) && !g.call && g.phase === phase;
      n++
    )
      hour(g);
  }
  let remaining = skip
    ? Math.max(0, skip * 150 - g.seconds)
    : 4 * Math.min(seconds, pro ? 3600 : 1);
  while (remaining > 0 && !g.call && phase === g.phase) {
    let chunk = Math.min(remaining, 150 - g.seconds);
    for (const minute of [15, 30, 45]) {
      const trigger = minute * 2.5;
      if (g.seconds < trigger && g.seconds + chunk >= trigger) {
        // Use the exact event time for both a one-second tick and a skipped day.
        const prior = g.seconds;
        g.seconds = trigger;
        activity(g, minute);
        if (g.hour >= 9 && g.hour < 17) {
          Ops.opsTick(g);
          if (!g.call) Ops.openOps(g);
          Events.reviewIncidents(g);
          stampChanges(g);
        }
        if (g.call) {
          g.seconds = Math.ceil(trigger);
          return;
        }
        g.seconds = prior;
      }
    }
    g.seconds += chunk;
    remaining -= chunk;
    if (g.seconds >= 150) {
      g.seconds = 0;
      hour(g);
      if (!skip && g.hour === 17)
        for (
          let overnight = 0;
          overnight < 16 && !g.call && g.phase === phase;
          overnight++
        )
          hour(g);
      if (!skip && g.call && remaining > 0 && remaining < 4)
        g.seconds = remaining;
    }
  }
}
export function renewal(g: Career, s: Slot) {
  return (
    !!s.firm &&
    (s.id * 37 + g.year) % 100 < Math.min(93, satisfaction(g).exhibitors - 5)
  );
}
export function nextSeason(g: Career, keep: boolean) {
  if (g.phase !== 4) return;
  let balance = totals(g).balance,
    plan = g.plan,
    history = g.history;
  for (const p of g.staff) p.raised = 0;
  let spring = !g.spring,
    year = g.year + (spring ? 1 : 0);
  let next = {
    ...freshCareer(false, (g.scheduleSeed ^ year ^ Number(spring)) >>> 0),
    year,
    spring,
    history,
    step: 5,
    team: g.team,
    staff: g.staff,
    ceo: g.ceo,
    capital: balance,
    office: g.office,
    name: g.name,
    format: g.format,
    brand: g.brand,
    logo: g.logo,
    hall: g.hall,
    theme: g.theme,
    days: g.days,
    ticket: g.ticket,
    rate: g.rate,
    size: g.size,
    seq: g.seq,
    reputation: g.reputation,
    date: year + (spring ? "-04-15" : "-10-15"),
  };
  if (balance < 100000) {
    next.capital = 130000;
    next.reputation = Math.max(1, next.reputation - 8);
    log(next, "Recovery financing restored cash to £130,000 · reputation −8.");
  }
  next.plan = plan.map((s) =>
    keep && renewal(g, s)
      ? { ...s, status: "sold" as const }
      : { ...s, firm: "", price: 0, status: "available" as const },
  );
  next.dayStart.balance = next.capital;
  P.carryPeople(g, next);
  Object.assign(g, next);
}
export function parseCareer(data: string): Career {
  let g: Career = JSON.parse(data);
  if (g?.version !== 31 || g.practice) throw Error("Unsupported career");
  g.practice = false;
  g.theme ??= 0;
  if (
    ![0, 1, 2].includes(g.theme) ||
    !Number.isInteger(g.hall) ||
    g.hall < 0 ||
    g.hall >= halls.length
  )
    throw Error("Invalid venue or office");
  g.caseCount ??= g.outcomes?.length ?? 0;
  g.scheduleSeed ??= (g.seed ^ 0x34a81d) >>> 0;
  g.notices ??= [];
  g.timeline ??= [];
  g.storyID ??= 0;
  g.movements ??= [];
  g.lastMark ??= null;
  g.dailyOpen ??= null;
  g.sales ??= Sales.freshSales(g.seed);
  g.incidents ??= Events.freshIncidents();
  Ops.migrateOps(g);
  P.loadPeople(g);
  Events.validateIncidents(g);
  if (
    !Sales.validateSales(g) ||
    !Array.isArray(g.notices) ||
    !Array.isArray(g.timeline) ||
    !Array.isArray(g.movements) ||
    g.movements.some(
      (r) => !Number.isFinite(r.amount) || typeof r.reason !== "string",
    ) ||
    g.timeline.some(
      (r) =>
        typeof r.msg !== "string" ||
        typeof r.time !== "string" ||
        !Number.isSafeInteger(r.id),
    )
  )
    throw Error("Invalid trading history");
  for (const s of sold(g))
    if (!s.booking) {
      const old = bookingRow(g, s);
      if (old) s.booking = old.key;
    }
  if (
    g?.version !== 31 ||
    !Number.isInteger(g.step) ||
    g.step < 0 ||
    g.step > 6 ||
    !Number.isInteger(g.phase) ||
    g.phase < 0 ||
    g.phase > 4 ||
    !Number.isInteger(g.seconds) ||
    g.seconds < 0 ||
    g.seconds >= 150 ||
    !Array.isArray(g.staff) ||
    g.staff.length !== 24 ||
    g.staff.some((p, i) => p.id !== i) ||
    g.ceo.id !== -1 ||
    new Set(g.team).size !== g.team.length ||
    g.team.some((i) => !Number.isInteger(i) || i < 0 || i >= 24) ||
    departments.some((_, i) => count(g, i) > 3)
  )
    throw Error("Invalid roster");
  for (let p of [g.ceo, ...g.staff])
    if (
      !valid(p.profile) ||
      !Array.isArray(p.levels) ||
      p.levels.length !== 5 ||
      p.levels.some((v) => !Number.isInteger(v) || v < 0 || v > 100) ||
      p.levels.filter((v) => v === 100).length > 1 ||
      typeof p.name !== "string" ||
      !Array.isArray(p.look) ||
      p.look.length !== 10 ||
      p.look.some(
        (v, i) =>
          !Number.isInteger(v) ||
          v < 0 ||
          v >= [3, 6, 5, 5, 5, 3, 3, 3, 3, 2][i],
      ) ||
      (p.community && !Number.isSafeInteger(p.community)) ||
      !Number.isInteger(p.pay) ||
      p.pay < 0 ||
      p.pay > 500000 ||
      (p.face &&
        !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(p.face))
    )
      throw Error("Invalid person");
  if (
    g.ceo.pay !== 0 ||
    !Number.isInteger(g.size) ||
    g.size < 0 ||
    g.size > 3 ||
    g.plan.length > 500 ||
    g.plan.some((s) => !fits(s, g.plan, g.size)) ||
    new Set(g.plan.map((s) => s.id)).size !== g.plan.length ||
    !Number.isSafeInteger(g.elapsed) ||
    !Number.isFinite(g.capital) ||
    g.ledger.some(
      (r) => !Number.isFinite(r.value) || !Number.isFinite(r.paid),
    ) ||
    new Set(g.ledger.map((r) => r.key)).size !== g.ledger.length ||
    (g.call && g.call !== "film" && !Object.hasOwn(questions(g), g.call))
  )
    throw Error("Invalid edition");
  if (!Array.isArray(g.reports)) {
    g.reports = [];
    g.adBudget = 800;
    g.adSpent = 0;
    g.dayStart = {
      ...totals(g),
      sold: sold(g).length,
      visitors: g.visitors,
      registrations: g.registrations,
    };
  }
  if (
    ![0, 400, 800, 1600].includes(g.adBudget) ||
    !Number.isSafeInteger(g.adSpent) ||
    g.adSpent < 0 ||
    g.adSpent > 1600 ||
    !g.dayStart ||
    g.reports.some(
      (r) => !r || typeof r.watch !== "string" || typeof r.label !== "string",
    )
  )
    throw Error("Invalid day report");
  if (g.step === 6 && !g.dailyOpen) {
    g.dailyOpen = openingSnapshot(g);
    g.lastMark = {
      id: g.storyID,
      balance: totals(g).balance,
      forecast: totals(g).forecast,
    };
  }
  return g;
}

// A separate tutorial, never persisted to or settled against the timed career.
export const practiceCalls = [
  "corner",
  "sick",
  "breakfast",
  "bids",
  "overload",
  "film",
  "queue",
  "training",
];
export function rehearsal(source: Career) {
  const g = freshCareer(false, source.seed);
  g.practice = true;
  g.ceo = structuredClone(source.ceo);
  g.team = source.team.slice();
  g.staff = structuredClone(source.staff);
  g.step = 5;
  for (const id of [0, 6, 12, 18]) if (!count(g, id / 6)) g.team.push(id);
  g.size = 1;
  g.rate = 350;
  g.days = 2;
  g.planning = 5;
  g.ticket = 12;
  g.hall = 0;
  g.name = "Wave Expo";
  g.year = 2027;
  g.spring = true;
  g.reputation = 52;
  g.registrations = 0;
  g.quality = 65;
  g.heat = 0;
  g.booked = [];
  g.team.forEach((id) => {
    g.staff[id].away = 0;
    g.staff[id].cover = false;
    g.staff[id].reason = "";
    g.staff[id].pending = -1;
  });
  launch(g);
  post(g, "practice-pay", "Team and office costs for the show", -daily(g) * 11);
  return g;
}
export function playPractice(g: Career, n: number, preview = false) {
  const i = practiceCalls.indexOf(g.call === "sponsor" ? "film" : g.call);
  if (i < 0 || !resolve(g, g.call, n)) return false;
  if (i === 1 && n === 0) post(g, "practice-cover", "Sick cover", -540);
  const message = g.feed[0];
  if (i > 0 && i < 4) {
    const extra = Math.max(
      1,
      Math.round(1.8 + Math.min(1.8, capacity(g, 0)) + (g.quality - 65) * 0.08),
    );
    for (const s of available(g).slice(0, extra)) book(g, s);
    log(g, message + " · Sales filled " + extra + " more stands.");
  }
  g.phase = i >= 4 ? 2 : i === 3 ? 1 : 0;
  const next = practiceCalls[i + 1];
  if (i === 3)
    for (const p of team(g)) {
      p.away = 0;
      p.reason = "";
      p.cover = false;
    }
  if (preview && next) return true;
  if (next) ask(g, next);
  if (!g.call) {
    g.visitors = Math.round(
      g.registrations *
        Math.min(1, 0.33 + g.quality * 0.005 + capacity(g, 1) * 0.045),
    );
    post(g, "practice-tickets", "Visitors", g.ticket * g.visitors);
    const renewals = sold(g).filter((s) => renewal(g, s)).length;
    g.feed.unshift(renewals + " exhibitors want to come back.");
    g.phase = 4;
  }
  return true;
}

export function readiness(p: Person) {
  const [energy, happiness, focus, motivation, stress] = p.levels;
  const base = (energy + happiness + focus + motivation + 100 - stress) / 5;
  const penalty =
    Math.max(0, 45 - energy) * 0.35 + Math.max(0, stress - 60) * 0.4;
  return Math.max(12, Math.min(99, Math.round(base - penalty)));
}
export function advice(p: Person): [number, string] {
  const [energy, happiness, focus, motivation, stress] = p.levels;
  if (p.away)
    return [-1, p.cover ? "My work is covered." : "Can someone cover my work?"];
  if (energy < 35 || stress > 72 || focus < 36)
    return [6, "I’m exhausted. A week off would help me recover."];
  if (stress >= 35) return [1, "I’m feeling the pressure. Can we talk?"];
  if (energy < 70) return [0, "I could use a quick breather."];
  if (happiness < 73 || motivation < 70)
    return [2, "It would help to know what went well."];
  return [0, "I can take a short break between calls."];
}
export function projection(g: Career, practice = false) {
  const t = totals(g);
  if (!practice || g.phase === 4) return t.forecast;
  const services = g.booked.length ? 0 : packages.reduce((a, b) => a + b[1], 0);
  const tickets =
    Math.round(
      g.registrations *
        Math.min(1, 0.33 + g.quality * 0.005 + capacity(g, 1) * 0.045),
    ) * g.ticket;
  const offered = g.plan
    .filter((s) => s.status === "held")
    .reduce((sum, s) => sum + price(s) - cost(s), 0);
  return cash(t.profit - services + tickets + offered);
}
export function forecastChoice(g: Career, n: number, practice = false) {
  if (g.call === "salesOffer")
    return cash(totals(g).forecast + Sales.salesImpact(g, n));
  // A copy keeps the real decision, payments and random stream untouched.
  const estimate = (option: number) => {
    const a = structuredClone(g);
    if (practice) playPractice(a, option, true);
    else resolve(a, g.call, option);
    return projection(a, practice);
  };
  if (g.call === "corner" && n === 1) {
    const odds = Math.min(
      1,
      0.35 + g.ceo.profile[1] / 100 + capacity(g, 0) * 0.07,
    );
    const deal = g.plan.find((p) => p.id === g.target);
    return cash(
      odds * (estimate(0) + (deal ? price(deal) * 0.1 : 0)) +
        (1 - odds) * estimate(2),
    );
  }
  return estimate(n);
}

export function satisfaction(g: Career) {
  const workers = team(g);
  const peopleScore =
    workers.reduce((sum, p) => {
      const [energy, happy, focus, drive, stress] = p.levels;
      return (
        sum +
        energy * 0.2 +
        happy * 0.35 +
        focus * 0.1 +
        drive * 0.15 +
        (100 - stress) * 0.2
      );
    }, 0) / Math.max(1, workers.length);
  const staff = Math.min(99, Math.round(peopleScore));
  const exhibitors = Math.max(
    0,
    Math.min(99, Math.round(g.quality + g.heat * 0.45 + (staff - 75) * 0.3)),
  );
  return { staff, exhibitors };
}
export function invest(g: Career, kind: "team" | "exhibitors") {
  const key = "care-package-" + kind + "-" + g.phase;
  const employees = kind === "team",
    fee = employees ? 250 * team(g).length : 3500;
  if (
    g.phase >= 4 ||
    g.call ||
    !team(g).length ||
    totals(g).balance < fee ||
    !post(
      g,
      key,
      employees ? "Team recovery budget" : "Exhibitor help desk",
      -fee,
    )
  )
    return false;
  if (employees)
    for (const p of team(g)) {
      adjust(p, 1, 8);
      adjust(p, 0, 5);
      adjust(p, 4, -5);
    }
  else g.quality += 5;
  log(
    g,
    (employees ? "Recovery budget approved" : "Exhibitor help desk staffed") +
      " · " +
      money(fee),
  );
  return true;
}
export function impact(g: Career, n: number, practice = false) {
  const a = structuredClone(g);
  if (practice) playPractice(a, n, true);
  else resolve(a, g.call, n);
  const after = satisfaction(a),
    before = satisfaction(g);
  return {
    cash: cash(totals(a).balance - totals(g).balance),
    staff: after.staff - before.staff,
    exhibitors: after.exhibitors - before.exhibitors,
    profit:
      g.call === "salesOffer"
        ? Math.round(Sales.salesImpact(g, n))
        : Math.round(
            (g.call === "corner" && n === 1
              ? forecastChoice(g, n, practice)
              : projection(a, practice)) - projection(g, practice),
          ),
  };
}

function openingSnapshot(g: Career) {
  const { staff, exhibitors } = satisfaction(g),
    { won, lost, discounts } = Sales.salesTotals(g);
  return {
    staff,
    exhibitors,
    won,
    lost,
    discounts,
    variance: Ops.opsSummary(g).variance,
    movements: g.movements.length,
    forecast: totals(g).forecast,
  };
}
export type DayReport = {
  openingCash?: number;
  closingCash?: number;
  receipts?: number;
  payments?: number;
  openingTeam?: number;
  openingExhibitors?: number;
  openingForecast?: number;
  wins?: number;
  lost?: number;
  discounts?: number;
  variance?: number;
  highlight?: Update;
  label: string;
  revenue: number;
  spent: number;
  net: number;
  cash: number;
  stands: number;
  visits: number;
  marketing: number;
  registrations: number;
  forecast: number;
  watch: string;
  team: number;
  exhibitors: number;
};
export function tradingDay(g: Career) {
  return (
    g.day +
    (g.phase > 0 ? g.planning : 0) +
    (g.phase > 1 ? 3 : 0) +
    (g.phase > 2 ? g.days : 0)
  );
}
export function dailyReport(g: Career, label: string): DayReport {
  const today = totals(g),
    last = g.dayStart;
  const revenue = cash(today.revenue - last.revenue),
    spent = cash(today.costs - last.costs);
  const score = satisfaction(g),
    absent = team(g).find((p) => p.away && !p.cover);
  const tired = team(g)
    .filter((p) => !p.away)
    .sort((a, b) => readiness(a) - readiness(b))[0];
  const watch =
    today.balance < 0
      ? "Cash is overdrawn. Pause ads and avoid new commitments."
      : today.forecast < 0 && g.phase !== 4
        ? "A loss is forecast. Check unsold space and supplier costs."
        : g.phase === 4
          ? "Check renewals before booking the next edition."
          : absent
            ? absent.name + " is away without cover. Arrange help in Team."
            : tired && readiness(tired) < 60
              ? tired.name + " needs a break. Check their energy in Team."
              : score.staff < 75
                ? "Team satisfaction is below 75%. Consider the recovery budget."
                : score.exhibitors < 75
                  ? "Exhibitor satisfaction is below 75%. Improve buyer turnout or fund the help desk."
                  : today.forecast < 0
                    ? "A loss is forecast. Check your stand prices and campaign spend."
                    : !g.phase && available(g).length
                      ? "Review unsold stands and set tomorrow’s marketing budget."
                      : "Keep an eye on staffing and supplier cover.";
  const open = g.dailyOpen;
  const { won, lost, discounts } = Sales.salesTotals(g);
  const payments = g.movements.slice(open?.movements ?? 0);
  const netCash = cash(today.balance - last.balance);
  const receipts = cash(
    payments.reduce((v, m) => v + Math.max(0, m.amount), 0),
  );
  const paid = cash(payments.reduce((v, m) => v - Math.min(0, m.amount), 0));
  const unknown = cash(netCash - receipts + paid);
  return {
    openingCash: last.balance,
    closingCash: today.balance,
    receipts: cash(receipts + Math.max(0, unknown)),
    payments: cash(paid - Math.min(0, unknown)),
    openingTeam: open?.staff,
    openingExhibitors: open?.exhibitors,
    openingForecast: open?.forecast,
    wins: won - (open?.won ?? 0),
    lost: lost - (open?.lost ?? 0),
    discounts: cash(discounts - (open?.discounts ?? 0)),
    variance: cash(Ops.opsSummary(g).variance - (open?.variance ?? 0)),
    label,
    revenue,
    spent,
    net: cash(revenue - spent),
    cash: cash(today.balance - last.balance),
    stands: sold(g).length - last.sold,
    visits: g.visitors - last.visitors,
    marketing: g.adSpent + Sales.campaignSpend(g),
    registrations: g.registrations - last.registrations,
    forecast: today.forecast,
    watch,
    team: score.staff,
    exhibitors: score.exhibitors,
  };
}
function finishDay(g: Career) {
  const label = phases[g.phase] + " · Day " + g.day;
  const spend = g.adSpent + Sales.campaignSpend(g),
    day = tradingDay(g);
  const highlight = g.timeline
    .filter((t) => t.owner >= 0 && t.time.startsWith("D" + day + " "))
    .sort((a, b) => Math.abs(b.forecast) - Math.abs(a.forecast))[0];
  closeDay(g);
  g.adSpent = 0;
  if (g.phase < 4) P.startDay(g);
  const report = dailyReport(g, label);
  report.highlight = highlight;
  report.marketing = spend;
  g.dailyOpen = openingSnapshot(g);
  g.reports = [report, ...g.reports].slice(0, 14);
  g.dayStart = {
    ...totals(g),
    sold: sold(g).length,
    visitors: g.visitors,
    registrations: g.registrations,
  };
  log(g, label + " closed · " + money(report.net) + " net. " + report.watch);
}
function activity(g: Career, minute: number) {
  if (g.hour < 9 || g.hour >= 17) return;
  if (g.phase === 0) {
    const work = g.day % 7 !== 6 && g.day % 7 !== 0;
    if (minute === 15) {
      commercialFollowup(g);
      const capacityNow = capacity(g, 2);
      const amount = Math.max(
        0,
        Math.min(g.adBudget - g.adSpent, Math.ceil(g.adBudget / 8)),
      );
      const spend =
        amount && capacityNow > 0 && totals(g).balance >= amount ? amount : 0;
      const signups = Math.round(
        capacityNow *
          ((work ? 10 : 3) + Math.sqrt(spend) * 6 * adEfficiency(g)) *
          Math.min(1, 6 / g.planning),
      );
      if (
        spend &&
        post(g, "ads" + g.elapsed, "Marketing · visitor campaign", -spend)
      )
        g.adSpent += spend;
      g.registrations += signups;
      const qualified = Sales.salesMarketing(g, spend);
      if (g.hour === 9 && Sales.quiet(g) && available(g).length)
        log(
          g,
          "Slow market · organic stand enquiries down 80% today. Consider a targeted buyer campaign.",
          Sales.pitchId(g),
        );
      log(
        g,
        "Marketing · " +
          (spend
            ? money(spend) +
              (adEfficiency(g) < 1 ? " spent off target" : " spent")
            : "Organic reach") +
          " · " +
          signups +
          " registrations · " +
          qualified +
          " new leads.",
        workerOnDuty(g, 2),
      );
    } else if (minute === 30) {
      const leads = Math.round(
        capacity(g, 3) * (work ? 23 : 6) * Math.min(1, 6 / g.planning),
      );
      g.registrations += leads;
      log(
        g,
        "Content · " + leads + " sign-ups from the speaker programme.",
        workerOnDuty(g, 3),
      );
    } else {
      const pitch = work
        ? Sales.salesPitch(g)
        : "Weekend · Campaigns are running. Sales returns on Monday.";
      log(
        g,
        pitch,
        team(g).find((p) => pitch.startsWith(p.name + " ·"))?.id ?? -1,
      );
    }
  } else if (g.phase === 2)
    log(
      g,
      "Show floor · " +
        g.visitors +
        " visitors checked in · " +
        satisfaction(g).exhibitors +
        "% exhibitor satisfaction.",
    );
  else
    log(
      g,
      "Operations · " +
        (g.phase === 1 ? "Build-up" : "Breakdown") +
        " · " +
        team(g).filter((p) => !p.away || p.cover).length +
        " staffed positions.",
    );
}
export function setMarketing(g: Career, limit: number) {
  if (g.phase || ![0, 400, 800, 1600].includes(limit)) return;
  g.adBudget = limit;
  log(
    g,
    "Marketing budget · " +
      money(limit) +
      " a day. Already spent today · " +
      money(g.adSpent) +
      ".",
    workerOnDuty(g, 2),
  );
}
