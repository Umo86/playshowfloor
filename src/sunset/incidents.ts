import * as S from "./simulation.ts";
import type { Career, Call } from "./simulation.ts";
import { availability } from "./peopleEvents.ts";
import { opsPerformance, recordOpsExpense } from "./ops.ts";
import { commercialCases, commercialFollowup } from "./commercialCases.ts";
import { vendorCases, vendorFollowup } from "./vendorCases.ts";
import { venueCases, venueFollowup } from "./venueCases.ts";

export type Scenario = {
  question(g: Career): Call | undefined;
  resolve(g: Career, n: number): string;
};
export type IncidentKey =
  | "artwork"
  | "rigging"
  | "duplicate"
  | "equipment"
  | "breakout"
  | "handback"
  | "catering"
  | "sponsorExit"
  | "targeting"
  | "hall";
export function freshIncidents() {
  return {
    active: null as IncidentKey | null,
    queueLoss: 0,
    duplicateDue: 0,
    adStatus: 0 as 0 | 1 | 2 | 3,
    adStart: -1,
    catering: null as { guarantee: number; owner: number } | null,
    history: [] as {
      key: IncidentKey;
      title: string;
      decision: string;
      day: number;
      worker: number;
      outcome: string;
      cash: number;
      forecast: number;
    }[],
  };
}

// The hall lease is fixed. Only unworked roster shifts in a completely
// empty outer zone can be released before the build crew signs off.
export const zoneStaff = (g: Career) => 2 * 180 * g.days;
export function leaseZone(g: Career) {
  if (
    g.step !== 6 ||
    g.size >= 3 ||
    g.phase ||
    g.call ||
    g.practice ||
    S.totals(g).balance < 18500 ||
    g.ledger.some((r) => r.key === "space" + (g.size + 1))
  )
    return false;
  g.size++;
  const staff = zoneStaff(g);
  S.post(g, "space" + g.size, "Zone " + g.size + " · lease", -18500, -7400);
  const key = "zone-staff-" + g.size;
  S.post(g, key, "Zone " + g.size + " · two event hosts", -staff, 0);
  recordOpsExpense(g, key);
  S.log(
    g,
    "Zone " +
      g.size +
      " reserved · £7,400 deposit paid. £11,100 rent and " +
      S.money(staff) +
      " staffing due at close. Add stands before sales end.",
  );
  return true;
}
function emptyZones(g: Career) {
  const zones = [];
  for (let i = g.size; i > 0; i--) {
    const edge = S.dimensions(i - 1);
    if (
      g.plan.some(
        (s) =>
          (s.x + s.w > edge || s.y + s.h > edge) &&
          (s.firm || s.kind >= 3 || !["available", "draft"].includes(s.status)),
      )
    )
      break;
    const row = g.ledger.find((r) => r.key === "zone-staff-" + i);
    if (!row || row.paid !== 0 || row.value >= 0) break;
    zones.push(row);
  }
  return zones;
}
const hall: Scenario = {
  question(g) {
    if (g.phase !== 1 || g.day !== 1) return;
    const zones = emptyZones(g);
    if (!zones.length) return;
    const cost = zones.reduce((v, r) => v - r.value, 0);
    return [
      1,
      "Empty exhibition space",
      (zones.length === 1
        ? "Our extra zone has"
        : zones.length + " extra zones have") +
        " no exhibitors. The " +
        S.money(zones.length * 7400) +
        " deposit stays paid and " +
        S.money(11100 * zones.length) +
        " rent is due at close. Can I release the hosts before their shifts lock?",
      [
        ["Close unused space · save " + S.money(cost) + " in staffing", 0, 0],
        ["Keep a buyer lounge · retain hosts and improve footfall", 0, 0],
      ],
    ];
  },
  resolve(g, n) {
    const zones = emptyZones(g);
    if (n === 1) {
      g.heat += 5;
      return "Visitor lounge retained. Host costs stay in the budget and buyer traffic improves.";
    }
    const saved = zones.reduce((v, r) => v - r.value, 0);
    for (const r of zones) {
      r.value = 0;
      r.label += " · shifts cancelled";
    }
    g.size -= zones.length;
    const edge = S.dimensions(g.size);
    g.plan = g.plan.filter((s) => s.x + s.w <= edge && s.y + s.h <= edge);
    if (!g.plan.some((s) => s.id === g.standView)) g.standView = 0;
    return (
      "Empty space closed before roster lock. " +
      S.money(saved) +
      " of future staffing removed. Rent unchanged."
    );
  },
};
const cases: Record<IncidentKey, Scenario> = {
  ...commercialCases,
  ...venueCases,
  ...vendorCases,
  hall,
};
export function incidentQuestion(g: Career) {
  const k = g.incidents.active;
  if (k && Object.hasOwn(cases, k)) return cases[k].question(g);
}
export function validateIncidents(g: Career) {
  const a = g.incidents;
  const nat = (v: number) => Number.isSafeInteger(v) && v >= 0;
  const known = (key: string) => Object.hasOwn(cases, key);
  const c = a.catering;
  if (
    !nat(a.queueLoss) ||
    !nat(a.duplicateDue) ||
    ![0, 1, 2, 3].includes(a.adStatus) ||
    !Number.isInteger(a.adStart) ||
    a.adStart < -1 ||
    a.adStart > g.elapsed ||
    (c !== null &&
      (!c ||
        !Number.isInteger(c.guarantee) ||
        c.guarantee < 60 ||
        c.guarantee > 140 ||
        !Number.isInteger(c.owner) ||
        c.owner < -1 ||
        c.owner >= 24 ||
        !g.ledger.some((r) => r.key === "venue-catering"))) ||
    !Array.isArray(a.history) ||
    a.history.length > 10 ||
    new Set(a.history.map((e) => e.key)).size !== a.history.length ||
    a.history.some(
      (e) =>
        !known(e.key) ||
        !nat(e.day) ||
        !Number.isInteger(e.worker) ||
        e.worker < -1 ||
        e.worker >= g.staff.length ||
        typeof e.title !== "string" ||
        typeof e.decision !== "string" ||
        typeof e.outcome !== "string" ||
        !Number.isFinite(e.forecast) ||
        !Number.isFinite(e.cash),
    ) ||
    (g.call === "incident") !== (a.active !== null) ||
    (a.active !== null &&
      (!known(a.active) ||
        a.history.some((e) => e.key === a.active) ||
        !incidentQuestion(g)))
  )
    throw Error("Invalid supplier decision");
}
export function openIncident(g: Career, key: IncidentKey) {
  if (
    g.practice ||
    g.step !== 6 ||
    g.phase >= 4 ||
    g.call ||
    g.incidents.active ||
    g.incidents.history.some((h) => h.key === key)
  )
    return false;
  const call = cases[key].question(g);
  if (!call) return false;
  const p = S.team(g)
    .filter(
      (p) =>
        !p.away &&
        p.pending < 0 &&
        S.dept(p) === call[0] &&
        availability(g, p) > 0,
    )
    .sort((a, b) => S.readiness(b) - S.readiness(a) || a.id - b.id)[0];
  g.who = p?.id ?? -1;
  g.incidents.active = key;
  g.call = "incident";
  return true;
}
export function resolveIncident(g: Career, n: number) {
  const key = g.incidents.active;
  if (!key || g.call !== "incident") return false;
  const q = incidentQuestion(g);
  if (!q?.[3][n]) return false;
  const worker = g.who,
    before = S.totals(g);
  const outcome = cases[key].resolve(g, n);
  const after = S.totals(g);
  g.incidents.history.unshift({
    key,
    title: q[1],
    decision: q[3][n][0],
    worker,
    day: S.tradingDay(g),
    outcome,
    cash: Math.round(100 * (after.balance - before.balance)) / 100,
    forecast: Math.round(100 * (after.forecast - before.forecast)) / 100,
  });
  g.outcomes.push("incident-" + key);
  g.incidents.active = null;
  g.call = "";
  g.who = -1;
  S.log(g, outcome, worker);
  return true;
}
export function followups(g: Career) {
  if (g.practice || g.step !== 6 || g.phase >= 4) return;
  commercialFollowup(g);
  vendorFollowup(g);
  venueFollowup(g);
}
// Stable event-specific draws never consume the trading or personnel streams.
// An older outstanding decision has priority. Recheck once per quarter until
// closing time, but never reroll a risk because the player reloaded a save.
function roll(g: Career, key: string) {
  let n = (g.ops.seed ^ 0xd4bc3527) >>> 0;
  for (let i = 0; i < key.length; i++)
    n = Math.imul(n ^ key.charCodeAt(i), 16777619);
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function reviewIncidents(g: Career) {
  if (
    g.step !== 6 ||
    g.practice ||
    g.call ||
    g.hour < 9 ||
    g.hour >= 17 ||
    g.phase === 4
  )
    return;
  const { day: d, hour: h, phase: p } = g;
  const offer = (k: IncidentKey, probability = 1) => {
    if (probability < 1) {
      const { execution, load } = opsPerformance(g);
      const chance = Math.min(
        0.85,
        probability * Math.min(1.65, load / Math.max(0.6, execution)),
      );
      if (roll(g, k) >= chance) return false;
    }
    return openIncident(g, k);
  };
  if (p === 0) {
    if (d > 1 && h >= 11 && offer("targeting")) return;
    if (d === g.planning && h >= 13 && offer("breakout")) return;
    if (d === g.planning && h >= 15) offer("rigging", 0.38);
  } else if (p === 1) {
    if (d === 1) {
      if (h >= 9 && offer("hall")) return;
      if (h >= 11 && offer("sponsorExit", 0.48)) return;
      if (h >= 14) offer("artwork", 0.42);
    } else if (d === 2) {
      if (h >= 10 && offer("catering")) return;
      if (h >= 13) offer("duplicate", 0.34);
    }
  } else if (p === 2 && d === 1 && h >= 10) offer("equipment", 0.4);
  else if (p === 3 && h >= 13) offer("handback");
}
