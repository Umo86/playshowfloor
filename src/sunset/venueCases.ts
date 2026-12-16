import * as S from "./simulation.ts";
import { recordOpsExpense } from "./ops.ts";
import type { Scenario } from "./incidents.ts";
import type { Career } from "./simulation.ts";

const cateringKey = "venue-catering";
const perPlace = 18;

// One exhibitor place per confirmed stand and one buyer voucher per 20
// opening-morning admissions. The estimate is replaced by actual check-ins.
function mealDemand(g: Career, arrivals: number) {
  return S.sold(g).length + Math.floor(arrivals / 20);
}

function guarantee(g: Career) {
  if (
    g.phase !== 1 ||
    g.incidents.catering ||
    g.ledger.some((r) => r.key === cateringKey)
  )
    return;
  const breakfast =
    g.programme.includes(0) ||
    g.ledger.some(
      (r) =>
        r.key.startsWith("decisionbreakfast-") &&
        r.value === -S.activities[0][1],
    );
  if (!breakfast && !g.programme.includes(1)) return;
  const booked = breakfast ? 100 : 140;
  const turnout = Math.min(
    1,
    Math.max(
      0,
      0.32 + g.quality * 0.005 + S.capacity(g, 1) * 0.04 + g.heat * 0.002,
    ),
  );
  const arrivals = Math.round((g.registrations * turnout) / (8 * g.days)) * 4;
  const expected = mealDemand(g, arrivals);
  const reduced = Math.max(booked * 0.6, Math.ceil(expected / 5) * 5);
  if (reduced >= booked) return;
  return {
    booked,
    reduced,
    expected,
    event: breakfast ? "buyer breakfast" : "reception",
  };
}

const catering: Scenario = {
  question(g) {
    const h = guarantee(g);
    if (!h) return;
    const forecast = (n: number) => S.money((n - h.expected) * perPlace);
    return [
      1,
      "Too many places at the table",
      "We guaranteed " +
        h.booked +
        " places for the " +
        h.event +
        " before RSVPs came in. Only " +
        h.expected +
        " look likely. Meadow Table will charge £18 per unused place at 13:00 on opening day. Shall I cut numbers before the deadline?",
      [
        [
          "Reduce to " +
            h.reduced +
            " · est. " +
            forecast(h.reduced) +
            " · late guests risk missing out",
          0,
          0,
        ],
        ["Keep " + h.booked + " places · est. " + forecast(h.booked), 0, 0],
      ],
    ];
  },
  resolve(g, n) {
    const h = guarantee(g);
    if (!h) return "";
    const places = n === 0 ? h.reduced : h.booked;
    const estimate = (places - h.expected) * perPlace;
    if (
      !S.post(
        g,
        cateringKey,
        "Meadow Table · estimate due opening day 13:00",
        -estimate,
        0,
      )
    )
      return "";
    g.incidents.catering = { guarantee: places, owner: g.who };
    recordOpsExpense(g, cateringKey);
    return (
      "Meadow Table · " +
      places +
      " places guaranteed. " +
      S.money(estimate) +
      " forecast, payable against opening check-ins at 13:00."
    );
  },
};

export function venueFollowup(g: Career) {
  const h = g.incidents.catering;
  if (
    !h ||
    g.practice ||
    g.phase < 2 ||
    (g.phase === 2 && g.day === 1 && g.hour < 13)
  )
    return;
  const row = g.ledger.find((r) => r.key === cateringKey);
  if (!row) return;
  const requested = mealDemand(g, g.visitors);
  const seats = Math.max(0, h.guarantee - requested);
  const turnedAway = Math.max(0, requested - h.guarantee);
  const quality = Math.min(4, Math.ceil(turnedAway / 5));
  g.quality -= quality;
  row.label = "Meadow Table · " + seats + " unused places × £18";
  row.value = seats ? -seats * perPlace : 0;
  S.settle(g, row, row.value, row.label);
  recordOpsExpense(g, cateringKey);
  g.incidents.catering = null;
  S.log(
    g,
    row.label +
      " · " +
      S.money(-row.value || 0) +
      " paid. " +
      (turnedAway
        ? turnedAway + " guests missed out · quality −" + quality + "."
        : "Check RSVPs before guaranteeing numbers next time."),
    h.owner,
  );
}

function breakoutBookings(g: Career) {
  if (
    g.phase > 1 ||
    !(
      g.programme.some((k) => k === 2 || k === 3) ||
      g.plan.some((s) => s.kind === 5) ||
      g.ledger.some((r) => r.key.startsWith("decisionstage-"))
    )
  )
    return;
  // Paid extras and effective content staff increase take-up. Only the
  // underbooked room can still be released at the concessionary rate.
  const interest = 0.65 + 0.35 * Math.min(2, S.capacity(g, 3));
  const seats = Math.min(
    g.registrations,
    Math.round((g.registrations * interest) / (g.days * 55)) +
      (g.programme.includes(3) ? 12 : 0),
  );
  if (seats >= 80) return;
  return seats;
}

const breakout: Scenario = {
  question(g) {
    const seats = breakoutBookings(g);
    if (seats === undefined) return;
    const loss = seats > 40 ? 3 : 1;
    return [
      3,
      "A half-empty breakout room",
      "Only " +
        seats +
        " signed up for the 120-seat Willow Suite. We can move to a shared 40-seat stage before the cancellation deadline or pay the full room hire at close.",
      [
        [
          "Move now · £400 · " +
            (seats > 40 ? "standing room" : "shared audio") +
            " · quality −" +
            loss,
          400,
          -loss,
        ],
        ["Keep the private suite · £2,600 at close", 0, 0],
      ],
    ];
  },
  resolve(g, n) {
    const seats = breakoutBookings(g);
    if (seats === undefined) return "";
    const key = "venue-breakout";
    if (
      !S.post(
        g,
        key,
        n === 0 ? "Willow Suite · session move" : "Willow Suite · room hire",
        n === 0 ? -400 : -2600,
        n === 0 ? -400 : 0,
      )
    )
      return "";
    recordOpsExpense(g, key);
    if (n === 0) g.quality -= seats > 40 ? 3 : 1;
    return (
      "Willow Suite · " +
      seats +
      " sign-ups. " +
      (n === 0
        ? "Moved to the shared stage for £400."
        : "£2,600 room hire due at close.") +
      " Check sign-ups before reserving a suite."
    );
  },
};

function handbackMinutes(g: Career) {
  if (g.phase !== 3 || g.booked[0] === 2 || !g.ops.orders.length) return;
  // Same-day dismantling starts at 09:00. Estimate the end time against the
  // 17:00 booking using floor area, hall access, staff and shift coverage.
  const area = S.sold(g).reduce((total, s) => total + s.w * s.h, 0);
  const minutes =
    260 +
    Math.max(0, g.size - 1) * 35 +
    (area / 24) * 7 +
    (g.booked[0] === 0 ? 45 : 0);
  const rate = Math.max(0.65, Math.min(1.4, S.capacity(g, 1)));
  const late = Math.ceil(minutes / rate) - 480;
  return late > 0 ? late : undefined;
}

const handback: Scenario = {
  question(g) {
    const late = handbackMinutes(g);
    if (late === undefined) return;
    const hours = Math.ceil(late / 60);
    const cost = hours * 1200;
    return [
      1,
      "We’re running past handback",
      S.halls[g.hall] +
        " needs the floor clear at 17:00. With " +
        S.sold(g).length +
        " stands and today’s crew, we’ll finish " +
        late +
        (late === 1 ? " minute" : " minutes") +
        " late. The venue bills £1,200 per started hour. Can I call in extra hands?",
      [
        ["Add a clearance crew now · £650", 650, 0],
        [
          "Accept overtime · " +
            hours +
            (hours === 1 ? " hour · " : " hours · ") +
            S.money(cost) +
            " at close",
          0,
          0,
        ],
      ],
    ];
  },
  resolve(g, n) {
    const late = handbackMinutes(g);
    if (late === undefined) return "";
    const key = "venue-handback";
    const hours = Math.ceil(late / 60);
    if (
      !S.post(
        g,
        key,
        n === 0
          ? "Handback · extra clearance crew"
          : "Handback · " +
              hours +
              (hours === 1 ? " started hour" : " started hours"),
        n === 0 ? -650 : -1200 * hours,
        n === 0 ? -650 : 0,
      )
    )
      return "";
    recordOpsExpense(g, key);
    return (
      (n === 0
        ? "Extra crew paid £650 to clear the hall by 17:00."
        : "Handback " +
          late +
          (late === 1 ? " minute late · " : " minutes late · ") +
          S.money(hours * 1200) +
          " due at close.") + " Include overtime or staff up before breakdown."
    );
  },
};

export const venueCases: Record<
  "catering" | "breakout" | "handback",
  Scenario
> = { catering, breakout, handback };
