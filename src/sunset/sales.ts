// The stream for incoming buyers is deliberately independent from conversion,
// staff and supplier rolls. Reading an account never consumes a random value.
import type { Career, Person, Slot, Call } from "./simulation.ts";
import * as S from "./simulation.ts";
import { adEfficiency } from "./commercialCases.ts";
import * as P from "./peopleEvents.ts";
import { exhibitorName } from "../data/people.ts";

type Terms = "normal" | "credit" | "exclusive";
type Buyer = {
  id: number;
  firm: string;
  budget: number;
  min: number;
  max: number;
  preference: number;
  expires: number;
  origin: number;
  stand: number;
  source: "marketing" | "returning" | "outbound";
  terms: Terms;
  discount: number;
  delay: boolean;
};
type Exception = {
  buyer: Buyer;
  closer: number;
  discount: number;
  reason: string;
  odds: number;
  price: number;
};
type Sale = {
  buyer: number;
  firm: string;
  origin: number;
  closer: number;
  stand: number;
  amount: number;
  margin: number;
  discount: number;
  credit: boolean;
  day: number;
  exclusive: boolean;
};
export type SalesState = {
  demand: number;
  outcome: number;
  slots: number;
  next: number;
  generated: number;
  leads: Buyer[];
  deals: Sale[];
  offer: Exception | null;
  priority: number;
  lastHour: number;
  lastMarketing: number;
  losses: Record<string, number>;
  handed: number;
  hour: number;
  calls: number;
  cycle?: number;
};
export function freshSales(seed: number): SalesState {
  return {
    demand: (seed ^ 0x69f027e5) >>> 0,
    outcome: (seed ^ 0x1ecbd399) >>> 0,
    slots: (seed ^ 0x819b717f) >>> 0,
    next: 1,
    generated: 0,
    leads: [],
    deals: [],
    offer: null,
    priority: 0,
    lastHour: -1,
    lastMarketing: -1,
    losses: {},
    handed: 0,
    hour: 0,
    calls: 0,
    cycle: seed >>> 0,
  };
}
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const money = (n: number) => Math.round(n * 100) / 100;
function draw(
  state: SalesState,
  key: "demand" | "outcome" | "slots" = "outcome",
) {
  let x = (state[key] = (state[key] + 0x6d2b79f5) >>> 0);
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
export function conversion(
  person: Person,
  condition: number,
  rate: number,
  fit = 1,
  handover = 1,
) {
  if (!(condition > 0 && rate > 0 && fit > 0 && handover > 0)) return 0;
  const skill =
    0.32 + 0.014 * (person.profile[0] - 20) + 0.006 * (person.profile[2] - 20);
  return clamp(
    skill * condition * clamp((350 / rate) ** 1.5, 0.25, 1.2) * fit * handover,
    0.04,
    0.85,
  );
}
const extra = (p: Person) => clamp((p.profile[1] - 15) / 50, 0, 0.4);
const available = (p: Slot) =>
  p.kind < 3 && !p.firm && p.status === "available";
const working = (day: number) => day % 7 !== 6 && day % 7 !== 0;
const team = (g: Career) =>
  S.team(g)
    .filter((p) => S.dept(p) === 0)
    .sort((a, b) => a.id - b.id);
const output = (g: Career, p: Person) =>
  p.pending >= 0 ? 0 : P.availability(g, p);
const name = (p: Person) => (p.away ? "Agency Sales" : p.name);
const worker = (p: Person) => (p.away ? -1 : p.id);
const area = (s: Slot) => s.w * s.h;
const scale = (g: Career) => Math.min(1, 5 / g.planning);
const maxBuyers = (g: Career) =>
  Math.max(10, g.plan.filter((s) => s.kind < 3).length * 3);
// Base demand on the published hall, independent of how many sellers have
// already closed accounts. A weak team cannot manufacture extra demand.
const market = (g: Career) =>
  Math.min(
    2.6,
    1.1 + g.plan.filter((s) => s.kind < 3 && s.status !== "draft").length / 48,
  );
function newLead(g: Career, source: Buyer["source"]) {
  const st = g.sales;
  if (
    st.generated >= maxBuyers(g) ||
    st.leads.length >= 32 ||
    !g.plan.some(available)
  )
    return false;
  const rnd = () => draw(st, "demand");
  const id = st.next++;
  const base = exhibitorName(id + g.year * 13 + 300, g.format);
  const used = (name: string) =>
    g.plan.some((s) => s.firm === name) ||
    st.deals.some((b) => b.firm === name) ||
    st.leads.some((b) => b.firm === name);
  let firm = base;
  if (used(firm)) firm = base + " " + id;
  if (used(firm)) return false;
  const size = rnd();
  const lo = size < 0.13 ? 4 : size < 0.9 ? 12 : 24;
  const hi = size < 0.13 ? 24 : size < 0.9 ? 36 : 144;
  const u = rnd();
  const terms: Terms =
    u < 0.009 ? "credit" : u < 0.014 ? "exclusive" : "normal";
  const v = rnd();
  st.leads.push({
    id,
    firm,
    source,
    origin: -1,
    stand: 0,
    min: lo,
    max: hi,
    budget: Math.round((0.8 + rnd() * 0.95) * 350 * (hi === 144 ? 72 : 24)),
    preference: Math.floor(rnd() * 4),
    expires: st.hour + 3 + Math.floor(rnd() * 4),
    terms,
    discount: v < 0.034 ? 0.1 : v < 0.24 ? 0.05 : 0,
    delay: rnd() < 0.23,
  });
  st.generated++;
  return true;
}
// One quiet trading day in each full planning week. The timing is stable across saves.
export function quiet(g: Career) {
  if (g.phase || g.practice || g.hour < 9 || g.hour >= 17) return false;
  const week = Math.floor((g.day - 1) / 7);
  const start = 2 + ((((g.sales.cycle ?? g.seed) >>> 0) + week * 7) % 3);
  return g.day === week * 7 + start;
}
const campaignKey = (g: Career) => "retarget-" + g.day;
export const campaignSpend = (g: Career) =>
  g.ledger.some((r) => r.key === campaignKey(g)) ? 900 : 0;
export const pitchId = (g: Career) =>
  S.team(g).find((p) => S.dept(p) === 2 && !p.away && output(g, p) > 0)?.id ??
  -1;
export function campaignOpen(g: Career) {
  return (
    quiet(g) &&
    g.step === 6 &&
    !g.call &&
    g.plan.some(available) &&
    !campaignSpend(g) &&
    !g.outcomes.includes(campaignKey(g)) &&
    g.sales.generated < maxBuyers(g) &&
    g.sales.leads.length < 32
  );
}
export function retarget(g: Career, approve: boolean) {
  if (!campaignOpen(g)) return false;
  const id = pitchId(g);
  if (id < 0) return false;
  const key = campaignKey(g);
  if (approve) {
    if (
      S.totals(g).balance < 900 ||
      !S.post(g, key, "Marketing · buyer retargeting", -900)
    )
      return false;
    let leads = 0;
    const capacity = clamp(Math.round(S.capacity(g, 2) * 3), 1, 5);
    for (let i = 0; i < capacity; i++) if (newLead(g, "marketing")) leads++;
    S.log(
      g,
      "Buyer campaign · " +
        leads +
        " qualified leads passed to Sales. Follow-up starts this hour.",
      id,
    );
  } else {
    S.team(g)
      .filter((p) => !p.away)
      .forEach((p) => S.adjust(p, 1, p.id === id ? -6 : -2));
    S.log(
      g,
      "CEO rejected the buyer campaign. Morale −6 for " +
        g.staff[id].name +
        ", −2 for colleagues on duty.",
      id,
    );
  }
  g.outcomes.push(key);
  g.caseCount++;
  return true;
}
export function salesMarketing(g: Career, spend: number): number {
  if (
    g.phase ||
    g.sales.lastMarketing === g.elapsed ||
    spend <= 0 ||
    !Number.isFinite(spend)
  )
    return 0;
  g.sales.lastMarketing = g.elapsed;
  const chance = clamp(
    Math.sqrt(spend / 100) * 0.46 * scale(g) * adEfficiency(g),
    0,
    0.95,
  );
  return draw(g.sales, "demand") < chance && newLead(g, "marketing") ? 1 : 0;
}
export function requestFollowUp(g: Career, id: number) {
  const slot = g.plan.find((s) => s.id === id);
  if (g.phase || g.call || !slot || !available(slot) || g.sales.priority === id)
    return false;
  g.sales.priority = id;
  S.log(g, "S" + id + " is first in line for the next suitable buyer.");
  return true;
}
export function salesPitch(g: Career) {
  const reps = team(g).filter((p) => output(g, p) > 0);
  if (!reps.length) return "No Sales cover · leads are waiting.";
  if (!g.plan.some(available) && !g.sales.leads.some((b) => b.stand))
    return "No published stands left to pitch.";
  const b = g.sales.leads.find((b) => b.stand);
  const p =
    reps.find((p) => p.id === b?.origin) || reps[g.sales.hour % reps.length];
  if (b)
    return name(p) + " · following up " + b.firm + " for S" + b.stand + ".";
  return (
    name(p) +
    (g.sales.priority
      ? " · checking leads for S" + g.sales.priority + "."
      : " · qualifying the next buyer.")
  );
}
function loss(g: Career, b: Buyer, why: string, p?: Person) {
  const st = g.sales;
  st.losses[why] = (st.losses[why] || 0) + 1;
  const slot = b.stand && g.plan.find((s) => s.id === b.stand);
  if (slot && slot.status === "held" && !slot.firm) {
    slot.status = "available";
    slot.expires = 0;
  }
  S.log(
    g,
    (p ? name(p) + " · " : "") + b.firm + " lost · " + why + ".",
    p ? worker(p) : -1,
  );
}
function select(g: Career, b: Buyer) {
  const slots = g.plan
    .filter(available)
    .filter((s) => area(s) >= b.min && area(s) <= b.max);
  if (!slots.length) return "no suitable space";
  const eligible = slots.filter((s) => S.price(s) * 0.9 <= b.budget);
  if (!eligible.length) return "above budget";
  return (
    eligible.find((s) => s.id === g.sales.priority) ??
    eligible.find(
      (s) => s.kind === b.preference || (b.preference === 3 && s.x === 4),
    ) ??
    eligible[0]
  );
}
function handover(g: Career, b: Buyer, p: Person) {
  if (b.origin < 0 || b.origin === p.id || p.away) return 1;
  const origin = g.staff[b.origin];
  return clamp(
    (0.87 + origin.profile[3] * 0.006) * P.cooperation(g, b.origin, p.id),
    0.65,
    1.12,
  );
}
function odds(
  g: Career,
  b: Buyer,
  s: Slot,
  p: Person,
  cut = 0,
  availability = output(g, p),
) {
  const fit =
    (s.kind === b.preference || (b.preference === 3 && s.x === 4) ? 1.08 : 1) *
    (b.source === "returning" ? 1.08 : 1);
  return conversion(
    p,
    availability,
    (S.price(s) * (1 - cut)) / area(s),
    fit,
    handover(g, b, p),
  );
}
// Fictional names end in a trade, occasionally followed by a branch number.
// Exclusive terms lapse when that exhibitor gives up their stand.
function category(firm: string) {
  const name = firm.replace(/ \d+$/, "");
  return (
    name.match(
      /(?:Plant Hire|Tool Hire|Tea Co|Farm Shop|Bakery Supply|Garden Rooms|Water Gardens|Garden Tools|Walking Co|\S+)$/,
    )?.[0] ?? name
  );
}
function restricted(g: Career, b: Buyer) {
  const trade = category(b.firm);
  return (
    (b.terms === "exclusive" &&
      g.plan.some((s) => s.firm && category(s.firm) === trade)) ||
    g.sales.deals.some(
      (d) =>
        d.exclusive &&
        category(d.firm) === trade &&
        g.plan.some((s) => s.firm === d.firm),
    )
  );
}
function sign(
  g: Career,
  b: Buyer,
  s: Slot,
  p: Person,
  cut: number,
  terms: Terms = "normal",
) {
  const st = g.sales;
  if (
    (!available(s) && s.status !== "held") ||
    s.firm ||
    s.kind >= 3 ||
    s.id !== b.stand ||
    g.plan.some((a) => a.firm === b.firm) ||
    st.deals.some((d) => d.buyer === b.id)
  )
    return false;
  const list = S.price(s);
  const who = worker(p);
  S.book(g, s, 1 - cut, who, b.firm, terms === "credit");
  if (!s.firm) return false;
  const margin = money(s.price - S.cost(s));
  st.deals.push({
    buyer: b.id,
    firm: s.firm,
    stand: s.id,
    origin: b.origin,
    closer: who,
    amount: s.price,
    margin,
    discount: money(list - s.price),
    day: g.day,
    credit: terms === "credit",
    exclusive: terms === "exclusive",
  });
  if (who < 0) return true;
  P.salesWin(g, who, margin, s.id);
  if (b.origin !== who && b.origin >= 0) {
    st.handed++;
    const friction = clamp(
      0.18 +
        (20 - p.profile[3]) * 0.018 +
        (p.levels[4] - 20) * 0.004 +
        1 -
        P.cooperation(g, b.origin, p.id),
      0.04,
      0.8,
    );
    if (draw(st) < friction) P.dispute(g, b.origin, p.id, s.id);
  } else if (
    team(g).length === 1 &&
    s.kind === 0 &&
    draw(st) < clamp((30 - p.profile[2]) * 0.004, 0.005, 0.09)
  ) {
    const ops = S.team(g).find(
      (r) => S.dept(r) === 1 && !r.away && r.pending < 0,
    );
    if (ops) P.dispute(g, ops.id, p.id, s.id, 1200);
  }
  return true;
}
function pitch(g: Career, b: Buyer, p: Person) {
  const st = g.sales;
  if (restricted(g, b)) {
    loss(g, b, "category already committed", p);
    return;
  }
  const repeated = !!b.stand;
  const slot = repeated
    ? g.plan.find(
        (s) => s.id === b.stand && s.status === "held" && !s.firm && s.kind < 3,
      )
    : select(g, b);
  if (!slot || typeof slot === "string") {
    loss(g, b, slot || "stand no longer available", p);
    return;
  }
  if (
    repeated &&
    (area(slot) < b.min || area(slot) > b.max || S.price(slot) * 0.9 > b.budget)
  ) {
    loss(g, b, "stand no longer suitable", p);
    return;
  }
  if (
    repeated &&
    draw(st) <
      clamp(
        0.05 + (18 - p.profile[2]) * 0.008 + (55 - p.levels[2]) * 0.006,
        0.01,
        0.6,
      )
  ) {
    loss(g, b, "missed follow-up", p);
    return;
  }
  if (st.priority === slot.id) st.priority = 0;
  if (!repeated) b.origin = worker(p);
  b.stand = slot.id;
  // Delay is a real call-back. Another employee must use a slot to take it over.
  if (
    !repeated &&
    b.delay &&
    st.hour < b.expires &&
    !(g.day === g.planning && g.hour === 16)
  ) {
    slot.status = "held";
    slot.expires = g.elapsed + 120;
    st.leads.push(b);
    S.log(
      g,
      name(p) + " · " + b.firm + " will call back about S" + slot.id + ".",
      worker(p),
    );
    return;
  }
  const list = S.price(slot);
  const terms = b.terms;
  const insufficient = list > b.budget;
  let cut = insufficient ? (list * 0.95 <= b.budget ? 0.05 : 0.1) : b.discount;
  if (
    cut === 0.05 &&
    !insufficient &&
    draw(st, "slots") < clamp(p.profile[0] / 60, 0.1, 0.7)
  )
    cut = 0;
  const amount = money(list * (1 - cut));
  const reason =
    amount - S.cost(slot) < amount * 0.2
      ? "less than 20% direct margin"
      : terms === "credit"
        ? "paying the deposit later"
        : terms === "exclusive"
          ? "category exclusivity"
          : cut > 0.05
            ? "a 10% discount"
            : cut > 0 && list >= 20000
              ? "a large discounted order"
              : "";
  const close = odds(g, b, slot, p, cut);
  if (draw(st) > close) {
    loss(g, b, repeated ? "buyer chose another show" : "quote declined", p);
    return;
  }
  if (reason) {
    // The buyer is ready to sign on these terms. Only the CEO may accept them.
    const hold = insufficient
      ? 0
      : list - S.cost(slot) < list * 0.2
        ? 0
        : odds(g, b, slot, p);
    st.offer = {
      buyer: b,
      closer: p.id,
      discount: cut,
      reason,
      odds: hold,
      price: list,
    };
    slot.status = "held";
    slot.expires = g.elapsed + 120;
    g.call = "salesOffer";
    g.who = worker(p);
    g.target = slot.id;
    g.standView = slot.id;
    S.log(
      g,
      name(p) + " needs approval for " + b.firm + " · " + reason + ".",
      worker(p),
    );
    return;
  }
  sign(g, b, slot, p, cut);
}
export function salesHour(g: Career) {
  const st = g.sales;
  if (
    g.phase ||
    g.step !== 6 ||
    g.call ||
    st.lastHour === g.elapsed ||
    g.hour < 9 ||
    g.hour >= 17 ||
    !working(g.day)
  )
    return;
  st.lastHour = g.elapsed;
  st.hour++;
  const previous = st.leads;
  st.leads = [];
  for (const b of previous) {
    if (b.expires < st.hour) loss(g, b, "deadline missed");
    else st.leads.push(b);
  }
  const reps = team(g).filter((p) => output(g, p) > 0);
  const slots = g.plan.filter(available);
  if (slots.length) {
    const count = scale(g) * market(g) * (quiet(g) ? 0.2 : 1);
    const incoming = Math.floor(count + draw(st, "demand"));
    for (let j = 0; j < incoming; j++)
      newLead(
        g,
        draw(st, "demand") < 0.14 && g.history.length
          ? "returning"
          : "outbound",
      );
  }
  if (!reps.length) {
    S.log(g, "Sales · nobody available to follow up this hour.");
    return;
  }
  if (!slots.length && !st.leads.some((b) => b.stand)) {
    S.log(g, "Sales · no available published space.");
    return;
  }
  if (!st.leads.length) {
    S.log(g, "Sales · prospecting. No qualified buyer this hour.");
    return;
  }
  // Equal deadlines rotate, breaking ties by stable staff ID, not array iteration.
  const turn = (st.hour - 1) % reps.length;
  const first = reps.slice(turn).concat(reps.slice(0, turn));
  const workers = first.concat(
    first.filter((p) => draw(st, "slots") < extra(p)),
  );
  const queue = st.leads.sort(
    (a, b) =>
      Number(!!b.stand) - Number(!!a.stand) ||
      a.expires - b.expires ||
      a.id - b.id,
  );
  st.leads = [];
  for (const p of workers) {
    if (g.call || !queue.length) break;
    const next = queue.shift()!;
    st.calls++;
    pitch(g, next, p);
  }
  st.leads.push(...queue);
  if (g.day === g.planning && g.hour === 16) {
    for (const b of st.leads) loss(g, b, "selling window closed");
    st.leads = [];
  }
}
export function closeSales(g: Career) {
  const remaining = g.sales.leads;
  g.sales.leads = [];
  for (const b of remaining) loss(g, b, "selling window closed");
  g.sales.priority = 0;
}
export function salesQuestion(g: Career): Call | undefined {
  const offer = g.sales.offer;
  if (!offer) return;
  const b = offer.buyer;
  const value = money(offer.price * (1 - offer.discount));
  const terms =
    b.terms === "credit"
      ? "Full balance on delivery."
      : b.terms === "exclusive"
        ? "We would turn away every later buyer in " + category(b.firm) + "."
        : "30% deposit now.";
  const line =
    b.firm +
    " wants S" +
    b.stand +
    " for " +
    S.money(value) +
    " against " +
    S.money(offer.price) +
    ". " +
    terms +
    " Can I agree?";
  const choices: Call[3] = [["Accept · " + S.money(value), 0, 0]];
  if (offer.odds)
    choices.push([
      "Insist on standard terms · " + Math.round(offer.odds * 100) + "% chance",
      0,
      0,
    ]);
  choices.push(["Release the stand", 0, 0]);
  return [0, "Approval needed · " + offer.reason, line, choices];
}
export function salesResolve(g: Career, n: number) {
  const st = g.sales,
    o = st.offer;
  if (g.call !== "salesOffer" || !o || ![0, 1, 2].includes(n)) return false;
  const b = o.buyer;
  const slot = g.plan.find((s) => s.id === b.stand);
  const p = g.staff[o.closer];
  const valid =
    slot &&
    slot.status === "held" &&
    !slot.firm &&
    slot.kind < 3 &&
    S.price(slot) === o.price &&
    area(slot) >= b.min &&
    area(slot) <= b.max &&
    money(o.price * (1 - o.discount)) <= b.budget &&
    !restricted(g, b) &&
    g.team.includes(o.closer);
  g.who = -1;
  g.call = "";
  st.offer = null;
  if (valid && (n === 0 || (n === 1 && o.odds > 0 && draw(st) < o.odds))) {
    if (
      sign(
        g,
        b,
        slot,
        p,
        n === 0 ? o.discount : 0,
        n === 0 ? b.terms : "normal",
      )
    )
      return true;
  }
  loss(
    g,
    b,
    !valid
      ? "offer changed"
      : n === 2 || !o.odds
        ? "stand released"
        : "terms declined",
    p,
  );
  return true;
}
// Absence counts down in elapsed hours, mediation and care in working hours.
// Project each staffed trading slot without advancing the live simulation.
function tradingOffsets(g: Career) {
  const offsets: number[] = [];
  let start = 9 - g.hour - (g.hour < 9 ? 24 : 0);
  for (let day = g.day; day <= g.planning; day++, start += 24) {
    if (!working(day)) continue;
    for (let i = 0; i < 8; i++) if (start + i >= 0) offsets.push(start + i);
  }
  return offsets;
}
function scheduled(g: Career, p: Person, offsets: number[]) {
  const plan = g.peopleState.longLeave;
  const future = plan && plan.worker === p.id ? plan : null;
  const helper = P.handover(g, p);
  const loadUntil = helper < 0 ? 0 : g.staff[helper].away;
  const condition = S.readiness(p) / 80;
  let busy = g.peopleState.roster[p.id].busy;
  let pending = p.pending;
  let holiday = 0;
  const byHour = offsets.map((t) => {
    if (t < p.away) return p.cover ? 0.85 : 0;
    if (t < holiday) return 0;
    if (
      future &&
      g.elapsed + t >= future.day * 24 &&
      g.elapsed + t < future.day * 24 + future.hours
    )
      return 0;
    if (busy > 0) {
      busy--;
      return 0;
    }
    if (pending >= 0) {
      if (pending === 6) holiday = t + 1 + 168;
      pending = -1;
      return 0;
    }
    return condition * (t < loadUntil ? 0.8 : 1);
  });
  const active = byHour.filter((v) => v > 0);
  const slots = active.length * (1 + extra(p));
  const availability =
    active.reduce((sum, v) => sum + v, 0) / (active.length || 1);
  return { p, slots, availability, byHour };
}
// Only forecast slots a staffed team could actually work before doors open.
// Remove each held lot from available inventory before calculating replacement odds.
export function salesForecast(g: Career): number {
  if (g.phase) return 0;
  const st = g.sales;
  const offsets = tradingOffsets(g);
  const hours = offsets.length;
  const reps = team(g)
    .map((p) => scheduled(g, p, offsets))
    .filter((r) => r.availability > 0);
  const work = reps.reduce((sum, r) => sum + r.slots, 0);
  const inventory = g.plan.filter(available).length;
  const outstanding = st.leads.filter((b) => b.stand).length;
  const newBuyers = Math.max(0, maxBuyers(g) - st.generated);
  const arrivals = Math.min(
    newBuyers,
    scale(g) *
      (hours *
        (market(g) + 0.46 * Math.sqrt(g.adBudget / 800) * adEfficiency(g)) -
        (quiet(g) ? Math.max(0, 17 - g.hour) * market(g) * 0.8 : 0)),
  );
  const expected = Math.min(
    Math.max(0, work - outstanding),
    arrivals + st.leads.length - outstanding,
  );
  const share = inventory ? Math.min(1, expected / inventory) : 0;
  let margin = 0;
  for (const s of g.plan) {
    const value = S.price(s);
    if (s.status === "held" && !s.firm && s.kind < 3) {
      const lead = st.leads.find((q) => q.stand === s.id);
      if (!lead) margin += value - S.cost(s);
      else if (hours && work) {
        const deadline = Math.min(hours, lead.expires - st.hour);
        for (let t = 0; t < deadline; t++) {
          const onDuty = reps.filter((r) => r.byHour[t] > 0);
          if (!onDuty.length) continue;
          const chance =
            onDuty.reduce(
              (sum, r) => sum + odds(g, lead, s, r.p, 0, r.byHour[t]),
              0,
            ) / onDuty.length;
          margin += (value - S.cost(s)) * chance;
          break;
        }
      }
    } else if (share && work && available(s)) {
      const rate = value / area(s);
      const fit = clamp((600 - rate) / 180, 0, 1);
      const probability =
        reps.reduce(
          (v, r) => v + conversion(r.p, r.availability, rate) * r.slots,
          0,
        ) / work;
      margin += (value - S.cost(s)) * share * probability * fit;
    }
  }
  return money(margin);
}
export function salesImpact(g: Career, n: number) {
  const o = g.sales.offer;
  if (!o || g.call !== "salesOffer") return 0;
  if (n === 0) return money(-o.price * o.discount);
  const estimate = structuredClone(g);
  salesResolve(estimate, 2);
  const released = salesForecast(estimate) - salesForecast(g);
  return money(n === 1 ? released * (1 - o.odds) : released);
}
export function salesTotals(g: Career) {
  const st = g.sales;
  let margin = 0,
    discounts = 0;
  const wins: Record<number, number> = {};
  for (const d of st.deals) {
    margin += d.margin;
    discounts += d.discount;
    if (d.closer >= 0) wins[d.closer] = (wins[d.closer] || 0) + 1;
  }
  const losses = Object.entries(st.losses).sort((a, b) => b[1] - a[1]);
  return {
    won: st.deals.length,
    lost: losses.reduce((n, [, v]) => n + v, 0),
    margin: money(margin),
    discounts: money(discounts),
    reason: losses[0]?.[0] || "",
    wins,
  };
}
function int(n: number, min = 0) {
  return Number.isSafeInteger(n) && n >= min;
}
const seller = (id: number) => int(id, -1) && id < 6;
const box = (n: number) => Number.isFinite(n) && n >= 0 && n < 1e10;
function validBuyer(b: Buyer) {
  return (
    b &&
    int(b.id, 1) &&
    typeof b.firm === "string" &&
    b.firm.length > 0 &&
    b.firm.length < 130 &&
    box(b.budget) &&
    int(b.min, 1) &&
    int(b.max, b.min) &&
    int(b.preference) &&
    int(b.expires) &&
    seller(b.origin) &&
    int(b.stand) &&
    ["marketing", "outbound", "returning"].includes(b.source) &&
    ["normal", "exclusive", "credit"].includes(b.terms) &&
    [0, 0.05, 0.1].includes(b.discount) &&
    typeof b.delay === "boolean"
  );
}
export function validateSales(g: Career): boolean {
  const s = g.sales;
  if (
    !s ||
    ![
      s.demand,
      s.outcome,
      s.slots,
      s.hour,
      s.generated,
      s.handed,
      s.calls,
      s.priority,
    ].every((n) => int(n)) ||
    !int(s.lastHour, -1) ||
    !int(s.lastMarketing, -1) ||
    !int(s.next, 1) ||
    !Array.isArray(s.leads) ||
    s.leads.length > 32 ||
    !Array.isArray(s.deals) ||
    s.deals.length > 2500 ||
    !s.losses ||
    typeof s.losses !== "object" ||
    Array.isArray(s.losses) ||
    !Object.values(s.losses).every((n) => int(n))
  )
    return false;
  const o = s.offer;
  if ((g.call === "salesOffer") !== !!o) return false;
  if (
    o &&
    (!validBuyer(o.buyer) ||
      !o.buyer.stand ||
      ![0, 0.05, 0.1].includes(o.discount) ||
      !int(o.closer) ||
      !seller(o.closer) ||
      typeof o.reason !== "string" ||
      !box(o.odds) ||
      o.odds > 1 ||
      !box(o.price) ||
      o.price <= 0 ||
      !g.plan.some(
        (row) =>
          row.id === o.buyer.stand &&
          row.status === "held" &&
          row.kind < 3 &&
          !row.firm &&
          S.price(row) === o.price,
      ))
  )
    return false;
  const buyers = s.leads.concat(o ? [o.buyer] : []);
  if (
    !buyers.every(validBuyer) ||
    !s.deals.every(
      (d) =>
        d &&
        int(d.buyer, 1) &&
        seller(d.origin) &&
        seller(d.closer) &&
        int(d.stand, 1) &&
        typeof d.firm === "string" &&
        box(d.amount) &&
        box(d.discount) &&
        Number.isFinite(d.margin) &&
        typeof d.credit === "boolean" &&
        typeof d.exclusive === "boolean" &&
        int(d.day, 1),
    )
  )
    return false;
  const holds = buyers.filter((b) => b.stand);
  if (
    new Set(holds.map((b) => b.stand)).size !== holds.length ||
    !holds.every((b) =>
      g.plan.some(
        (row) =>
          row.id === b.stand &&
          row.status === "held" &&
          !row.firm &&
          row.kind < 3,
      ),
    )
  )
    return false;
  const ids = buyers.map((b) => b.id).concat(s.deals.map((d) => d.buyer));
  const firms = buyers.map((b) => b.firm).concat(s.deals.map((d) => d.firm));
  const lost = Object.values(s.losses).reduce((total, n) => total + n, 0);
  return (
    s.generated === ids.length + lost &&
    new Set(ids).size === ids.length &&
    new Set(firms).size === firms.length &&
    ids.every((id) => id < s.next)
  );
}
