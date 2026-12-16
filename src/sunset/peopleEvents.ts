import * as S from "./simulation.ts";
import { recordOpsExpense } from "./ops.ts";
import type { Career, Person, Call } from "./simulation.ts";

type Kind =
  | "absence"
  | "review"
  | "raise"
  | "strain"
  | "credit"
  | "promise"
  | "mentoring"
  | "retention";
type Story = {
  id: number;
  kind: Kind;
  worker: number;
  other: number;
  stand: number;
  value: number;
  opened: number;
  reason: string;
};
type FollowUp = { worker: number; other: number; due: number; message: string };
const memory = () => ({
  wins: 0,
  margin: 0,
  saved: 0,
  stand: -1,
  covered: 0,
  hours: 0,
  recognition: 0,
  lastRaise: -100,
  lastAsk: -100,
  lastCase: -100,
  returned: -100,
  busy: 0,
  missed: 0,
  reviewAt: -1,
  target: 0,
  targetWins: false,
  snoozedUntil: -1,
  snoozedReason: "",
  lastCheck: -1,
  lowHours: 0,
  affectedAt: -100,
  deadline: 0,
});

export function newPeople(seed: number) {
  return {
    illnesses: (seed ^ 0x81c9a9f9) >>> 0,
    leave: (seed ^ 0x24be097d) >>> 0,
    stories: (seed ^ 0xf94dd267) >>> 0,
    serial: 0,
    hours: 0,
    day: -1,
    windows: [] as number[],
    count: 0,
    lastTick: -1,
    lastSpread: -100,
    roster: Array.from({ length: 24 }, memory),
    relations: {} as Record<string, { score: number; at: number }>,
    queue: [] as Story[],
    current: null as Story | null,
    follow: [] as FollowUp[],
    longLeave: null as null | {
      worker: number;
      day: number;
      hours: number;
      reason: string;
    },
  };
}
type People = ReturnType<typeof newPeople>;
type Stream = "illnesses" | "stories" | "leave";
function draw(state: People, k: Stream) {
  let x = (state[k] = (state[k] + 0x6d2b79f5) >>> 0);
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}
const atWork = (g: Career) =>
  S.team(g)
    .filter((p) => !p.away && p.pending < 0 && !g.peopleState.roster[p.id].busy)
    .sort((a, b) => a.id - b.id);
const pair = (a: number, b: number) =>
  [Math.min(a, b), Math.max(a, b)].join("-");
const reasonKeys: Kind[] = [
  "absence",
  "raise",
  "review",
  "credit",
  "promise",
  "strain",
  "mentoring",
  "retention",
];

export function loadPeople(g: Career) {
  if (g.peopleState === undefined) g.peopleState = newPeople(g.seed);
  const state = g.peopleState;
  if (state && Array.isArray(state.roster)) {
    state.lastSpread ??= -100;
    for (const m of state.roster)
      if (m) {
        m.lowHours ??= 0;
        m.affectedAt ??= -100;
        m.deadline ??= 0;
        if (
          ![0, 1, 2].includes(m.deadline) ||
          !Number.isSafeInteger(m.lowHours) ||
          m.lowHours < 0 ||
          !Number.isSafeInteger(m.affectedAt)
        )
          throw Error("Invalid team pressure");
      }
  }
  const member = (id: number) => Number.isInteger(id) && id >= 0 && id < 24;
  const valid = (c: Story) =>
    c &&
    member(c.worker) &&
    (c.other === -1 || member(c.other)) &&
    (!["credit", "promise", "mentoring"].includes(c.kind) ||
      (member(c.other) && c.other !== c.worker)) &&
    reasonKeys.includes(c.kind) &&
    Number.isSafeInteger(c.id) &&
    Number.isFinite(c.value) &&
    c.value >= 0 &&
    typeof c.reason === "string";
  if (
    !state ||
    !Array.isArray(state.roster) ||
    state.roster.length !== 24 ||
    state.roster.some(
      (m) =>
        !m ||
        Object.entries(memory()).some(([k, v]) => {
          const actual = m[k as keyof typeof m];
          return (
            typeof v !== typeof actual ||
            (typeof actual === "number" && !Number.isFinite(actual))
          );
        }),
    ) ||
    !Number.isSafeInteger(state.serial) ||
    !Number.isSafeInteger(state.lastSpread) ||
    ![state.illnesses, state.leave, state.stories].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 0xffffffff,
    ) ||
    !Number.isSafeInteger(state.hours) ||
    !Array.isArray(state.windows) ||
    !Array.isArray(state.queue) ||
    state.queue.some((c) => !valid(c)) ||
    (state.current && !valid(state.current)) ||
    !!state.current !== (g.call === "person") ||
    !Array.isArray(state.follow) ||
    state.follow.some(
      (c) => !member(c.worker) || typeof c.message !== "string",
    ) ||
    !state.relations ||
    Object.values(state.relations).some(
      (c) => !Number.isFinite(c.score) || Math.abs(c.score) > 10,
    ) ||
    (state.longLeave &&
      (!member(state.longLeave.worker) ||
        !Number.isSafeInteger(state.longLeave.day) ||
        ![7, 14, 42, 90].includes(state.longLeave.hours / 24) ||
        typeof state.longLeave.reason !== "string"))
  )
    throw Error("Invalid team diary");
}
export function carryPeople(g: Career, next: Career) {
  const old = structuredClone(g.peopleState);
  old.day = -1;
  for (const m of old.roster) {
    m.deadline = 0;
    m.lowHours = 0;
  }
  old.lastTick = -1;
  old.count = 0;
  old.current = null;
  old.windows = [];
  old.queue = old.queue.filter((c) => !["credit", "promise"].includes(c.kind));
  if (old.longLeave)
    old.longLeave.day = Math.max(
      0,
      old.longLeave.day - Math.floor(g.elapsed / 24),
    );
  next.peopleState = old;
}

// Keep earned pay and prior results, but a future rehire has no open requests.
export function depart(g: Career, id: number) {
  const s = g.peopleState;
  s.queue = s.queue.filter((c) => c.worker !== id && c.other !== id);
  s.follow = s.follow.filter((c) => c.worker !== id && c.other !== id);
  if (s.longLeave?.worker === id) s.longLeave = null;
  Object.assign(s.roster[id], {
    busy: 0,
    missed: 0,
    lowHours: 0,
    affectedAt: -100,
    deadline: 0,
    reviewAt: -1,
    target: 0,
    targetWins: false,
    snoozedUntil: -1,
  });
}

export function availability(g: Career, p: Person) {
  if (p.away) return p.cover ? 0.85 : 0;
  if (p.pending >= 0 || g.peopleState.roster[p.id].busy) return 0;
  const load = handover(g, p) >= 0 ? 0.8 : 1;
  return (S.readiness(p) / 80) * load;
}
export function salesWin(g: Career, id: number, margin: number, stand: number) {
  const m = g.peopleState.roster[id];
  if (!m || !g.team.includes(id) || g.staff[id].away) return;
  m.wins++;
  m.margin = Math.round((m.margin + margin) * 100) / 100;
  m.stand = stand;
}
export function saving(g: Career, id: number, amount: number) {
  const m = g.peopleState.roster[id];
  if (!m || !g.team.includes(id) || g.staff[id].away || amount <= 0) return;
  m.saved = Math.round((m.saved + amount) * 100) / 100;
}
export function cooperation(g: Career, a: number, b: number) {
  const rel = g.peopleState.relations[pair(a, b)];
  return Math.max(0.8, Math.min(1.1, 1 + (rel?.score || 0) * 0.04));
}
function enqueue(
  g: Career,
  kind: Kind,
  worker: number,
  reason: string,
  other = -1,
  stand = -1,
  value = 0,
) {
  const state = g.peopleState;
  if (
    [state.current, ...state.queue].some(
      (c) => c?.kind === kind && c.worker === worker && c.other === other,
    )
  )
    return false;
  const story = {
    id: ++state.serial,
    kind,
    worker,
    other,
    stand,
    value,
    opened: state.hours,
    reason,
  };
  state.queue.push(story);
  state.roster[worker].lastCase = state.hours;
  return true;
}
export function dispute(
  g: Career,
  source: number,
  closer: number,
  stand: number,
  value = 0,
) {
  const state = g.peopleState,
    k = pair(source, closer);
  const a = g.staff[source],
    b = g.staff[closer];
  if (
    !a ||
    !b ||
    a === b ||
    a.away ||
    b.away ||
    !g.team.includes(source) ||
    !g.team.includes(closer) ||
    !g.plan.some((s) => s.id === stand && s.firm) ||
    !Number.isFinite(value) ||
    value < 0
  )
    return false;
  const existing = state.relations[k];
  if (existing && state.hours - existing.at < 16) return false;
  const kind = value > 0 ? "promise" : "credit";
  if (
    !enqueue(
      g,
      kind,
      source,
      value > 0
        ? "Power outside the approved package"
        : "Lead ownership disputed",
      closer,
      stand,
      value,
    )
  )
    return false;
  state.relations[k] = { at: state.hours, score: existing?.score || 0 };
  return true;
}

// Match each gap to one specific colleague. Ties use stable worker IDs.
function assignments(g: Career) {
  const available = atWork(g),
    result = new Map<number, number>();
  for (const absent of S.team(g)
    .filter((p) => p.away && !p.cover && p.reason !== "Notice period")
    .sort((a, b) => a.id - b.id)) {
    const rank = (p: Person) =>
      (S.dept(p) === S.dept(absent) ? 100 : 0) +
      p.profile[3] +
      S.readiness(p) / 4;
    const helper = available
      .filter((p) => !result.has(p.id))
      .sort((a, b) => rank(b) - rank(a) || a.id - b.id)[0];
    if (helper) result.set(helper.id, absent.id);
  }
  return result;
}
export function handover(g: Career, p: Person) {
  if (!g.team.some((i) => g.staff[i].away && !g.staff[i].cover)) return -1;
  return assignments(g).get(p.id) ?? -1;
}
function applyCare(g: Career, p: Person, i: number) {
  const m = g.peopleState.roster[p.id];
  if (i === 0) S.adjust(p, 0, 1);
  if (i === 1) {
    S.adjust(p, 4, -1);
    S.adjust(p, 2, -1);
    p.trust += g.ceo.profile[4];
  }
  if (i === 2) {
    S.adjust(p, 1, 1);
    S.adjust(p, 3, 1);
    m.recognition = m.wins;
  }
  if (i === 3) S.adjust(p, 1, 2);
  if (i === 4) S.adjust(p, 3, p.levels[0] < 35 ? -1 : 2);
  if (i === 5) {
    S.adjust(p, 3, 3);
    m.recognition = m.wins;
  }
  if (i === 6) {
    p.away = 168;
    p.reason = "Holiday";
    p.cover = false;
  }
  if (i === 7 && !p.raised) {
    p.raised = g.elapsed + 1;
    p.pay = Math.round(p.pay * 1.05);
    m.lastRaise = g.peopleState.hours;
    m.reviewAt = -1;
    S.adjust(p, 1, 6);
  }
  S.log(g, p.name + " · " + S.care[i][0] + " completed.", p.id);
}
// Read the outgoing shift before applying any recoveries or handovers.
// One colleague can be affected at a time and cannot cascade into a new
// source purely through this effect.
function moraleAtWork(g: Career, staff: Person[]) {
  const state = g.peopleState;
  const upset = staff
    .filter((p) => p.levels[1] < 55)
    .sort((a, b) => a.levels[1] - b.levels[1] || a.id - b.id);
  for (const id of g.team) {
    const m = state.roster[id];
    m.lowHours = upset.some((p) => p.id === id) ? m.lowHours + 1 : 0;
  }
  if (staff.length < 2 || !upset.length) return;
  // Direct handovers inside a department are more exposed. Small teams
  // also work together across departments at the daily show briefing.
  const source = upset[0],
    pressure = state.roster[source.id].lowHours;
  const rank = (p: Person) =>
    (S.dept(source) === S.dept(p) ? 100 : 0) - p.profile[4];
  const colleague = staff
    .filter(
      (p) =>
        p.levels[1] > 55 && state.hours - state.roster[p.id].affectedAt >= 8,
    )
    .sort((a, b) => rank(b) - rank(a) || a.id - b.id)[0];
  if (!colleague) return;
  if (pressure === 1)
    S.log(
      g,
      source.name +
        " · Morale below 55. Check in before this affects " +
        colleague.name +
        ".",
      source.id,
    );
  if (pressure % 4 !== 0 || state.hours - state.lastSpread < 4) return;
  const loss = Math.min(
    colleague.levels[1] - 55,
    colleague.profile[4] > 24 ? 1 : 2,
  );
  S.adjust(colleague, 1, -loss);
  state.roster[colleague.id].affectedAt = state.hours;
  state.lastSpread = state.hours;
  S.log(
    g,
    source.name +
      "’s frustration is affecting " +
      colleague.name +
      " · Morale −" +
      loss +
      ". A chat or time off can break the cycle.",
    source.id,
  );
}

const rushWork = [
  ["Incorrect buyer terms · urgent contract correction", 680],
  ["Wrong delivery slot · emergency rebooking", 1250],
  ["Outdated mailing list · replacement campaign", 960],
  ["Session times mixed up · emergency programme update", 1100],
] as const;
function rushRisk(g: Career, p: Person) {
  const [skill, , reliability] = p.profile;
  return (
    S.readiness(p) +
      (skill + reliability - 40) / 3 -
      (handover(g, p) >= 0 ? 12 : 0) <
    68
  );
}
function checkDeadlines(g: Career, staff: Person[]) {
  const state = g.peopleState;
  for (const id of g.team) {
    const m = state.roster[id];
    if (!m.deadline) continue;
    const p = g.staff[id],
      d = S.dept(p);
    const [expense, fee] = rushWork[d];
    // An intervention or a staffed handover allows a second check.
    if (
      !staff.includes(p) ||
      !rushRisk(g, p) ||
      staff.some((q) => q.id !== id && S.dept(q) === d && S.readiness(q) >= 70)
    ) {
      m.deadline = 0;
      S.log(
        g,
        p.name +
          " · Workload reviewed. We avoided a " +
          S.money(fee) +
          " rush fee.",
        id,
      );
      continue;
    }
    if (--m.deadline > 0) continue;
    const key = "rework-" + d + "-" + id + "-" + state.hours;
    if (S.post(g, key, p.name + " · " + expense, -fee)) {
      if (d === 1) recordOpsExpense(g, key);
      S.log(
        g,
        p.name +
          " · " +
          expense +
          ". Paid " +
          S.money(fee) +
          " after two hours without support.",
        id,
      );
    }
  }
  // A print run and a live programme have real sign-off deadlines.
  const lastWeekday = g.planning - Math.max(0, ((g.planning + 6) % 7) - 4);
  const printing = g.phase === 0 && g.day === lastWeekday;
  const live = g.phase === 2 && g.day === 1;
  if ((!printing && !live) || ![11, 15].includes(g.hour)) return;
  const crew = S.team(g).filter((p) => S.dept(p) === 3);
  const covered = crew.some((p) => p.away && p.cover);
  const editors = crew.filter((p) => staff.includes(p));
  const ready =
    covered || editors.some((p) => !rushRisk(g, p)) || editors.length >= 2;
  const title = printing ? "Printed agenda" : "Stage timetable";
  const key = printing ? "agenda-print" : "stage-correction";
  const fee = printing ? 1450 : 900;
  const owner = editors[0]?.id ?? -1;
  if (g.hour === 11) {
    if (!ready)
      S.log(
        g,
        title +
          " needs a second check by 15:00. Arrange Content cover or risk " +
          S.money(fee) +
          " in corrections.",
        owner,
      );
    return;
  }
  if (
    ready ||
    state.roster.some((m, i) => S.dept(g.staff[i]) === 3 && m.deadline)
  )
    return;
  // If Content has just paid for a rushed update today, that covers the recheck.
  if (
    g.movements.some(
      (r) => r.day === S.tradingDay(g) && r.key.startsWith("rework-3-"),
    )
  )
    return;
  const issue = printing
    ? "Incorrect agenda · express reprint"
    : "Stage timetable errors · emergency technician";
  if (S.post(g, key, issue, -fee))
    S.log(
      g,
      issue + ". Paid " + S.money(fee) + ". Keep Content staffed for sign-off.",
      owner,
    );
}
export function workHour(g: Career, work: boolean) {
  const state = g.peopleState,
    extra = assignments(g);
  if (work) {
    state.hours++;
    if (!g.practice && g.step === 6 && g.phase < 4) {
      const staff = atWork(g);
      moraleAtWork(g, staff);
      checkDeadlines(g, staff);
    }
  }
  for (const p of g.staff) {
    if (p.notice > 0) p.notice--;
    if (!g.team.includes(p.id)) continue;
    const m = state.roster[p.id];
    if (p.away) {
      if (p.cover && p.away % 24 === 1)
        S.post(
          g,
          "relief-day" + p.id + "-" + g.elapsed,
          "Agency cover · " + p.name,
          -180,
        );
      if (!--p.away) {
        const reason = p.reason;
        if (reason === "Holiday") {
          S.adjust(p, 0, 35);
          S.adjust(p, 2, 35);
          S.adjust(p, 4, -25);
        } else if (reason !== "Notice period") {
          S.adjust(p, 0, 8);
          S.adjust(p, 4, -4);
        }
        p.reason = "";
        p.cover = false;
        m.returned = state.hours;
        S.log(
          g,
          p.name +
            (reason === "Notice period"
              ? " · First day on the team."
              : " · I’m back and ready for the handover."),
          p.id,
        );
      }
      continue;
    }
    if (!work) continue;
    if (m.busy > 0) {
      m.busy--;
      continue;
    }
    const i = p.pending;
    p.cool = 0;
    p.pending = -1;
    if (i >= 0) {
      applyCare(g, p, i);
      continue;
    }
    m.hours++;
    const helping = extra.get(p.id);
    if (helping !== undefined) {
      m.covered++;
      if (m.covered % 8 === 1)
        S.log(
          g,
          p.name +
            " picked up " +
            g.staff[helping].name +
            "’s handover. Less time for regular work.",
          p.id,
        );
    }
    const overloaded = g.phase > 0 || helping !== undefined;
    if (m.hours % 2 === 0) S.adjust(p, 0, overloaded ? -2 : -1);
    if (m.hours % 3 === 0) {
      S.adjust(p, 2, -1);
      if (overloaded) S.adjust(p, 4, 1);
    }
    if (m.hours % 4 === 0) S.adjust(p, 4, p.profile[4] > 24 ? 1 : 2);
    if (m.hours % 8 === 0) {
      S.adjust(p, 1, -1);
      S.adjust(p, 3, -1);
    }
    if (m.hours % 40 === 0) {
      if (g.office.includes(0)) S.adjust(p, 2, 2);
      if (g.office.includes(1)) S.adjust(p, 0, 1);
      if (g.office.includes(2)) S.adjust(p, 3, 1);
    }
  }
}

function beginLeave(g: Career, p: Person, hours: number, reason: string) {
  p.away = hours;
  p.reason = reason;
  p.cover = false;
  const helper = S.team(g).find((m) => handover(g, m) === p.id);
  const needsDecision =
    hours > 72 ||
    !atWork(g).some((m) => S.dept(m) === S.dept(p)) ||
    (!!helper && S.readiness(helper) < 60);
  S.log(
    g,
    p.name +
      " · " +
      reason +
      " for " +
      hours / 24 +
      (hours === 24 ? " day. " : " days. ") +
      (needsDecision
        ? "Julie is checking cover."
        : (helper?.name ?? "Julie") + " has the handover."),
    p.id,
  );
  if (needsDecision)
    enqueue(g, "absence", p.id, reason, helper?.id ?? -1, -1, hours);
}
export function startDay(g: Career) {
  if (g.practice || g.phase >= 4 || g.step !== 6) return;
  const state = g.peopleState,
    day = Math.floor(g.elapsed / 24);
  if (state.day === day) return;
  state.day = day;
  state.count = 0;
  state.windows = [
    10 + Math.floor(draw(state, "stories") * 3),
    14 + Math.floor(draw(state, "stories") * 3),
  ];
  const plan = state.longLeave;
  if (plan && plan.day <= day) {
    const p = g.staff[plan.worker];
    if (!g.team.includes(p.id)) state.longLeave = null;
    else if (!p.away && p.pending < 0) {
      beginLeave(g, p, plan.hours, plan.reason);
      state.longLeave = null;
    }
  }
  // One neutral daily draw for the entire team, independent of productivity.
  const eligible = atWork(g).filter(
    (p) => state.hours - state.roster[p.id].returned >= 16,
  );
  const odds = g.phase === 0 && g.planning > 5 ? 0.01 : 0.08;
  if (draw(state, "illnesses") < odds && eligible.length) {
    const patient =
      eligible[Math.floor(draw(state, "illnesses") * eligible.length)];
    beginLeave(
      g,
      patient,
      (1 + Math.floor(draw(state, "illnesses") * 3)) * 24,
      "Sick leave",
    );
  }
  if (
    !state.longLeave &&
    draw(state, "leave") < (g.planning > 5 ? 0.001 : 0.01)
  ) {
    const workers = eligible.filter((p) => !p.away);
    const p = workers[Math.floor(draw(state, "leave") * workers.length)];
    if (p) {
      const choice = Math.floor(draw(state, "leave") * 4),
        reason = [
          "Planned recovery",
          "Surgery recovery",
          "Parental leave",
          "Holiday",
        ][choice];
      state.longLeave = {
        worker: p.id,
        day: day + 2,
        hours: [14, 42, 90, 7][choice] * 24,
        reason,
      };
      S.log(
        g,
        "Julie · " +
          p.name +
          " will be away in two days for " +
          state.longLeave.hours / 24 +
          " days. I’ll coordinate cover.",
        p.id,
      );
    }
  }
}

function pitch(g: Career) {
  const state = g.peopleState;
  const pool: {
    who: number;
    kind: Kind;
    reason: string;
    weight: number;
    other: number;
  }[] = [];
  const staff = atWork(g);
  for (const p of staff) {
    const m = state.roster[p.id];
    if (
      state.hours - m.lastCase < 12 ||
      state.queue.some((c) => c.worker === p.id) ||
      state.current?.worker === p.id
    )
      continue;
    const add = (kind: Kind, reason: string, weight: number, other = -1) =>
      pool.push({
        who: p.id,
        kind,
        reason,
        weight: Math.max(0.15, Math.min(3, weight)),
        other,
      });
    const [energy, happy, focus, , stress] = p.levels;
    if (energy < 35 || stress > 72 || focus < 36) {
      add(
        "strain",
        energy < 35
          ? "I’m exhausted."
          : focus < 36
            ? "I’m struggling to concentrate."
            : "I’ve been under a lot of pressure.",
        3,
      );
      continue;
    }
    const merit =
      m.wins >= 3
        ? "I’ve signed " + m.wins + " new accounts."
        : m.saved >= 1000
          ? "I’ve saved " + S.money(m.saved) + " on supplier bills."
          : m.covered >= 16
            ? "I’ve spent " + m.covered + " hours covering colleagues."
            : "";
    if (
      merit &&
      m.reviewAt < 0 &&
      !p.raised &&
      state.hours - m.lastAsk >= 80 &&
      state.hours - m.lastRaise >= 80
    ) {
      const peer = S.team(g).some(
        (a) => S.dept(a) === S.dept(p) && a.pay > p.pay,
      );
      add(
        "raise",
        merit,
        (p.profile[1] / 16 +
          (peer ? 0.5 : 0) +
          (m.wins > m.recognition ? 0.45 : 0)) *
          (p.trust >= 40 ? 0.7 : 1),
      );
    }
    if ((m.missed > 0 || happy < 45) && state.hours - m.lastRaise >= 16)
      add(
        "retention",
        m.missed > 0
          ? "I was counting on that review."
          : "I’m losing confidence in this role.",
        2,
      );
    const helping = handover(g, p);
    if (helping >= 0 || stress >= 40 || energy < 60)
      add(
        "strain",
        helping >= 0
          ? "I’m covering " +
              g.staff[helping].name +
              "’s calls as well as my own."
          : "I’m falling behind on my workload.",
        1.5,
      );
    if (p.profile[3] >= 23) {
      const junior = staff.find(
        (q) =>
          q.id !== p.id &&
          S.dept(p) === S.dept(q) &&
          q.profile[0] < p.profile[0],
      );
      if (junior)
        add(
          "mentoring",
          "I could help " +
            junior.name +
            " prepare for the next client meeting.",
          p.profile[3] / 25,
          junior.id,
        );
    }
  }
  let n = draw(state, "stories") * pool.reduce((a, v) => a + v.weight, 0);
  const pick = pool.find((entry) => (n -= entry.weight) < 0);
  if (pick) enqueue(g, pick.kind, pick.who, pick.reason, pick.other);
}

function validStory(g: Career, c: Story) {
  const p = g.staff[c.worker];
  if (!g.team.includes(c.worker)) return false;
  if (c.kind === "absence") return p.away > 0 && !p.cover;
  if (c.kind === "raise" || c.kind === "review")
    return !p.raised && p.pending !== 7;
  if (c.kind === "credit" || c.kind === "promise")
    return (
      g.team.includes(c.other) &&
      g.plan.some((s) => s.id === c.stand && !!s.firm)
    );
  if (c.kind === "mentoring") return g.team.includes(c.other);
  if (c.kind === "strain") return !p.away && p.pending < 0;
  return true;
}
function important(c: Story) {
  return ["absence", "promise", "review"].includes(c.kind);
}
export function nextPerson(g: Career) {
  const state = g.peopleState;
  if (
    g.call ||
    g.practice ||
    g.phase >= 4 ||
    g.hour < 9 ||
    g.hour >= 17 ||
    state.current
  )
    return false;
  state.queue = state.queue.filter((c) => validStory(g, c));
  state.queue.sort(
    (a, b) => Number(important(b)) - Number(important(a)) || a.id - b.id,
  );
  const at = state.queue.findIndex(
    (c) =>
      (important(c) || state.count < 2) &&
      (c.kind === "absence" ||
        (!state.roster[c.worker].busy &&
          !g.staff[c.worker].away &&
          g.staff[c.worker].pending < 0 &&
          (c.other < 0 ||
            (!state.roster[c.other].busy &&
              !g.staff[c.other].away &&
              g.staff[c.other].pending < 0)))),
  );
  if (at < 0) return false;
  const current = state.queue.splice(at, 1)[0];
  state.current = current;
  state.count++;
  g.who = current.worker;
  g.call = "person";
  if (current.kind === "raise")
    state.roster[current.worker].lastAsk = state.hours;
  return true;
}
export function peopleTick(g: Career, work: boolean) {
  if (g.practice || g.phase >= 4 || g.step !== 6 || g.hour < 9 || g.hour >= 17)
    return;
  const state = g.peopleState;
  if (g.hour === 9) startDay(g);
  if (state.lastTick !== g.elapsed) {
    state.lastTick = g.elapsed;
    const due = state.follow.filter((f) => f.due <= state.hours);
    state.follow = state.follow.filter((f) => f.due > state.hours);
    for (const f of due)
      if (g.team.includes(f.worker))
        S.log(g, g.staff[f.worker].name + " · " + f.message, f.worker);
    for (const p of S.team(g)) {
      const m = state.roster[p.id];
      if (
        m.reviewAt >= 0 &&
        m.reviewAt <= state.hours &&
        !p.away &&
        !p.raised
      ) {
        const earned = (m.targetWins ? m.wins : m.hours) >= m.target;
        enqueue(
          g,
          "review",
          p.id,
          "We agreed to review my pay after " +
            m.target +
            (m.targetWins ? " sales" : " hours of work") +
            ". I’ve logged " +
            (m.targetWins ? m.wins : m.hours) +
            ".",
          -1,
          -1,
          earned ? 1 : 0,
        );
      }
    }
    if (
      work &&
      state.windows.includes(g.hour) &&
      draw(state, "stories") <
        [0.35, 0.55, 0.5, 0.35][g.phase] *
          (g.phase === 0 && g.planning > 5 ? 0.18 : 1)
    )
      pitch(g);
  }
  return nextPerson(g);
}

export function speakerId(g: Career) {
  const c = g.peopleState.current;
  return c && !(c.kind === "absence" && c.reason !== "Sick leave")
    ? c.worker
    : -1;
}
export function otherId(g: Career) {
  const c = g.peopleState.current;
  return c && ["promise", "credit", "mentoring"].includes(c.kind)
    ? c.other
    : -1;
}
export function peopleCall(g: Career): Call | undefined {
  const c = g.peopleState.current;
  if (!c) return;
  const p = g.staff[c.worker],
    other = g.staff[c.other],
    dept = S.dept(p);
  const m = g.peopleState.roster[p.id],
    newPay = Math.round(p.pay * 1.05);
  const remaining = Math.max(
    1,
    [g.planning + g.days + 4, g.days + 4, g.days + 1, 1][g.phase] - g.day + 1,
  );
  const payroll = S.money(((newPay - p.pay) * 1.17 * remaining) / 364);
  const raise =
    "5% raise · " + S.money(newPay) + "/yr · +" + payroll + " this edition";
  switch (c.kind) {
    case "absence": {
      const helper = S.team(g).find((m) => handover(g, m) === p.id);
      const briefing =
        c.reason === "Sick leave"
          ? "I’m off sick for "
          : p.name + " needs " + c.reason.toLowerCase() + " for ";
      const days = Math.ceil(p.away / 24);
      return [
        dept,
        "Cover needed",
        briefing +
          days +
          (days === 1 ? " day. " : " days. ") +
          (helper
            ? helper.name +
              " can pick up calls but will lose 20% of their own time."
            : "There’s nobody available for the handover."),
        [
          [
            "Agency cover · £180/day · " +
              S.money(days * 180) +
              " total · 85% output",
            0,
            2,
          ],
          [
            helper
              ? "Share the work · +6 stress for " + helper.name
              : "Leave the post unstaffed",
            0,
            -1,
          ],
          ["Reduce scope · −110 registrations", 0, -2, -110],
        ],
      ];
    }
    case "raise":
    case "review":
      return [
        dept,
        c.kind === "review" ? "Our pay review" : "Can we talk about pay?",
        c.reason + " Could we agree on a better package?",
        [
          [raise, 0, 0],
          ["One-off reward", 950, 0],
          [
            c.kind === "review"
              ? "Decline the raise"
              : dept === 0
                ? "Review in 2 working days · aim for 2 more deals"
                : "Review in 2 working days · aim for 12 more hours",
            0,
            0,
          ],
        ],
      ];
    case "credit":
      return [
        dept,
        "Whose lead was it?",
        "I found the buyer for S" +
          c.stand +
          " (" +
          (g.plan.find((s) => s.id === c.stand)?.firm ?? "shared lead") +
          "). " +
          other.name +
          " closed the sale and took all the credit. Can we agree who earned it?",
        [
          ["Recognise both · £50 voucher each", 2 * S.care[2][1], 0],
          ["Reward the closer alone · £50 voucher", S.care[2][1], 0],
          ["Julie mediates · one hour each", 0, 0],
        ],
      ];
    case "promise":
      return [
        dept,
        "Power wasn’t included",
        other.name +
          " offered free electricity on S" +
          c.stand +
          ". The contractor wants " +
          S.money(c.value) +
          ". What should I do?",
        [
          ["Honour the promise", c.value, 2],
          [
            "Agree to split the bill with the buyer",
            Math.round(c.value / 2),
            -1,
          ],
          ["Request removal with the buyer’s consent", 0, -3],
        ],
      ];
    case "strain":
      return [
        dept,
        "I need some help",
        c.reason + " Can we get help or move a deadline?",
        [
          ["Temporary help · +12 energy", 850, 2],
          ["Reduce scope · −10 stress", 0, -1, -130],
          [
            "Keep deadline · +8 stress · risk " +
              S.money(rushWork[dept][1]) +
              " in corrections",
            0,
            -2,
          ],
        ],
      ];
    case "retention":
      return [
        dept,
        "Thinking of leaving",
        c.reason + " I’d like to stay, but something needs to change.",
        [
          ["Offer a retention bonus", 950, 0],
          ["Agree a lighter workload", 0, -1, -70],
          ["Accept the resignation", 0, -3],
        ],
      ];
    case "mentoring":
      return [
        dept,
        "A little coaching",
        c.reason + " Could we spare an hour each?",
        [
          ["Approve the session · one hour each", 0, 1],
          ["Keep the team on regular duties", 0, 0],
        ],
      ];
  }
}
export function peopleQuestions(g: Career): Record<string, Call> {
  const q = peopleCall(g);
  return q ? { person: q } : {};
}

export function resolvePeople(g: Career, n: number) {
  const state = g.peopleState,
    c = state.current;
  if (!c || g.call !== "person" || !Number.isInteger(n)) return false;
  if (!validStory(g, c)) {
    state.current = null;
    g.call = "";
    g.who = -1;
    S.log(g, "Julie · This case has already been handled.");
    return false;
  }
  const call = peopleCall(g)!,
    option = call[3][n];
  if (!option) return false;
  const [label, cost, quality, regs = 0] = option;
  const p = g.staff[c.worker],
    other = g.staff[c.other],
    m = state.roster[p.id];
  const key = "people-" + c.id;
  const expense =
    c.kind === "credit"
      ? "Recognition · " +
        (n === 0 ? p.name + " and " : "") +
        other.name +
        " · S" +
        c.stand
      : p.name + " · " + call[1];
  if (cost && !S.post(g, key, expense, -cost)) return false;
  g.quality += quality;
  g.registrations = Math.max(0, g.registrations + regs);
  let result = label;
  function follow(message: string, delay = 8) {
    state.follow.push({
      worker: p.id,
      other: c!.other,
      due: state.hours + delay,
      message,
    });
  }
  function relation(points: number) {
    const id = pair(p.id, other.id);
    state.relations[id] = {
      score: Math.max(
        -10,
        Math.min(10, (state.relations[id]?.score || 0) + points),
      ),
      at: state.hours,
    };
  }
  function meet() {
    m.busy = 1;
    state.roster[other.id].busy = 1;
  }
  switch (c.kind) {
    case "absence": {
      const helper = S.team(g).find((q) => handover(g, q) === p.id);
      if (n === 0) {
        S.cover(g, p.id);
        result = "Cover arranged · £180 per day.";
      } else if (n === 1 && helper) S.adjust(helper, 4, 6);
      else if (n === 2 && helper) S.adjust(helper, 4, -4);
      break;
    }
    case "credit":
      if (n < 2) {
        state.roster[other.id].recognition = state.roster[other.id].wins;
        result = expense + " · " + S.money(cost) + " paid.";
      }
      if (n === 0) {
        relation(2);
        S.adjust(p, 1, 5);
        S.adjust(other, 1, -1);
        m.recognition = m.wins;
        follow("We’re sharing the next handover with " + other.name + ".", 16);
      }
      if (n === 1) {
        relation(-4);
        S.adjust(p, 1, -8);
        S.adjust(other, 1, 4);
        p.trust -= 10;
        follow("I’m less willing to hand over my next deal.", 16);
      }
      if (n === 2) {
        meet();
        relation(3);
        S.adjust(p, 4, -3);
        S.adjust(other, 4, -3);
        follow("We agreed who owns leads before the next call.", 16);
      }
      break;
    case "promise":
      if (cost) recordOpsExpense(g, key);
      relation([1, 2, -2][n]);
      S.adjust(p, 4, [0, -2, 4][n]);
      S.adjust(other, 1, [2, 0, -3][n]);
      result = [
        "Power approved · " + S.money(cost),
        "Buyer agreed to pay half · " + S.money(cost) + " to us",
        "Buyer accepted the revised scope but is unhappy.",
      ][n];
      follow("The S" + c.stand + " handover is settled.");
      break;
    case "raise":
    case "review":
      m.lastAsk = state.hours;
      m.reviewAt = -1;
      if (n === 0) {
        p.pay = Math.round(p.pay * 1.05);
        p.raised = g.elapsed + 1;
        m.lastRaise = state.hours;
        p.trust += 10;
        S.adjust(p, 1, 10);
        result = "New salary · " + S.money(p.pay) + " per year.";
      } else if (n === 1) {
        S.adjust(p, 1, 5);
        S.adjust(p, 3, 4);
        m.recognition = m.wins;
        result = "One-off £950 bonus paid.";
      } else if (c.kind === "raise") {
        m.reviewAt = state.hours + 16;
        m.targetWins = S.dept(p) === 0;
        m.target = m.targetWins ? m.wins + 2 : m.hours + 12;
        result =
          "Pay review due in two working days. Target · " +
          m.target +
          (m.targetWins ? " sales." : " hours worked.");
      } else {
        S.adjust(p, 1, c.value ? -12 : -3);
        if (c.value) {
          p.trust -= 15;
          m.missed++;
          result = "Target reached but raise declined. Trust has fallen.";
        } else
          result =
            "Target missed. We’ll revisit this after the next run of work.";
      }
      if (c.kind === "review" && n !== 2) {
        m.missed = 0;
        p.trust += 8;
      }
      break;
    case "strain":
      S.adjust(p, 0, [12, 5, -6][n]);
      S.adjust(p, 4, [-8, -10, 8][n]);
      if (n === 2) {
        m.deadline = 2;
        result =
          "Two hours to check my work. Offer support via Team or risk " +
          S.money(rushWork[S.dept(p)][1]) +
          " in rush fees.";
        break;
      }
      follow(
        [
          "That extra help gave me time to recover.",
          "The lighter workload took some pressure off.",
          "I’m still carrying the original deadline.",
        ][n],
      );
      break;
    case "mentoring":
      if (n === 0) {
        meet();
        relation(2);
        S.adjust(other, 2, 4);
        S.adjust(other, 3, 6);
        S.adjust(p, 1, 3);
        follow("We practised the client handover together.", 2);
      }
      break;
    case "retention":
      if (n === 2) {
        // Manual roster changes are locked during a case. Close this one first.
        g.call = "";
        if (!S.release(g, p.id)) {
          g.call = "person";
          g.quality -= quality;
          return false;
        }
        result = "Resignation accepted. Recruitment is open.";
      } else {
        m.missed = 0;
        S.adjust(p, 1, 12);
        S.adjust(p, 4, -8);
        p.trust += 8;
        follow("Thank you for listening. I’m staying on.");
      }
      break;
  }
  state.current = null;
  g.who = -1;
  g.call = "";
  g.outcomes.push("person-" + c.id);
  S.log(g, p.name + " · " + result, p.id);
  return true;
}

type Tip = { p: Person; action: number; line: string };
function suggestion(g: Career, p: Person): Tip | undefined {
  if (p.pending >= 0 || p.cool || p.cover || g.peopleState.roster[p.id].busy)
    return;
  if (p.away && p.reason === "Notice period") return;
  const [energy, happy, focus, drive, stress] = p.levels;
  if (
    !p.away &&
    energy >= 70 &&
    stress < 35 &&
    happy >= 70 &&
    drive >= 70 &&
    focus >= 60
  )
    return;
  const [action, text] = S.advice(p);
  const id = handover(g, p);
  const helper = id < 0 ? "" : "I’m also covering " + g.staff[id].name + ". ";
  if (
    !p.away &&
    focus < 60 &&
    energy >= 70 &&
    stress < 35 &&
    happy >= 70 &&
    drive >= 70
  )
    return {
      p,
      action: 0,
      line: helper + "My focus is slipping. Could I take a short break?",
    };
  return { p, action, line: helper + text };
}
export function checkIn(g: Career) {
  if (g.call || g.phase >= 4) return;
  const state = g.peopleState;
  const score = (p: Person) => (p.away ? -1 : S.readiness(p));
  return S.team(g)
    .map((p) => suggestion(g, p))
    .filter((v): v is Tip => {
      if (!v) return false;
      const m = state.roster[v.p.id];
      return (
        state.hours >= m.snoozedUntil || m.snoozedReason !== String(v.action)
      );
    })
    .sort(
      (a, b) =>
        score(a.p) - score(b.p) ||
        state.roster[a.p.id].lastCheck - state.roster[b.p.id].lastCheck ||
        a.p.id - b.p.id,
    )[0];
}
export function snooze(g: Career, id: number) {
  const state = g.peopleState,
    m = state.roster[id],
    p = g.staff[id];
  if (!m || !p || !g.team.includes(id)) return;
  m.lastCheck = state.hours;
  m.snoozedUntil = state.hours + 1;
  m.snoozedReason = String(suggestion(g, p)?.action ?? "");
}
