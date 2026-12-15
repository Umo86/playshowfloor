import { energyEffect } from "./personality.ts";
import { holidayWeek } from "./calendar.ts";
import { option, request, type Briefing } from "../data/briefings.ts";
import { cards } from "../data/cards.ts";
import { eligible } from "./live.ts";
import { clamp } from "./formulas.ts";
import { type Game, staffName, log, settle, roundState } from "./game.ts";
export const stages = [
  "Office planning",
  "Build-up",
  "Event days",
  "Breakdown",
  "Post-show",
];
export function stage(g: Game) {
  if (g.phase === "plan") return "Week " + g.week;
  if (g.simple)
    return g.phase === "build"
      ? "Build-up"
      : g.phase === "open"
        ? "Show days"
        : g.phase === "close"
          ? "Breakdown"
          : "Post-show";
  if (g.phase === "build") return "Build-up · Day " + g.day + " of 3";
  if (g.phase === "open")
    return (
      "Event day " +
      g.day +
      " of " +
      g.days +
      " · " +
      (g.period === 1 ? "Morning" : "Afternoon")
    );
  if (g.phase === "close")
    return "Breakdown · " + (g.period === 1 ? "Pack down" : "Handover");
  return (
    "Post-show · " + (g.period === 1 ? "Team debrief" : "Exhibitor follow-up")
  );
}
export function resolved(g: Game) {
  return g.rulings.some((r) =>
    g.phase === "plan" ? r.week === g.week : r.stage === stage(g),
  );
}
function tired(g: Game) {
  return g.team
    .filter((s) => !s.wait && !s.off)
    .sort((a, b) => a.energy + a.morale - b.energy - b.morale)[0];
}
function absence(g: Game, reason: string) {
  const s = tired(g);
  if (!s) return;
  s.off = true;
  s.away = reason;
  s.note = reason + " today. Please arrange cover.";
  log(g, staffName(s) + " · " + reason);
}
export function beginSite(g: Game) {
  g.reservePlots = g.items.filter((a) => a.id === -500 || (a.plot && a.id < 0));
  g.items = g.items.filter((a) => a.id !== -500 && !(a.plot && a.id < 0));
  g.day = 1;
  g.period = 1;
  g.running = false;
  log(g, "The keys are yours. Three days until doors open.");
}
export function staffIssue(g: Game): Briefing | undefined {
  const sick = g.team.find(
    (s) => s.off && !s.weeksAway && s.away === "Off sick",
  );
  if (
    sick &&
    g.week !== holidayWeek(g) &&
    g.week !== 10 &&
    g.week !== 1 &&
    g.week < 51
  )
    return {
      department: sick.dep,
      title: "An unexpected absence",
      text:
        staffName(sick) +
        " is off sick this week. A client briefing is still in the diary. Who takes it?",
      choices: [
        option("Send a freelance producer", -800, 0, 2, 1),
        option("Ask the team to cover", 0, 0, -1, 0, 0, -6),
        option("Reschedule the briefing", 0, -1, 0, -2),
      ],
    };
  const s = tired(g);
  if (!s) return;
  const name = staffName(s);
  if (g.week === holidayWeek(g))
    return {
      department: s.dep,
      title: "A holiday clashes with the deadline",
      text:
        name +
        " has booked a family trip during the exhibitor mailing. Who will cover the inbox this week?",
      choices: [
        {
          ...option("Approve leave and hire a temp", -950, 0, 3, 1),
          leave: s.id,
        },
        {
          ...option("Approve leave and split the calls", 0, 0, -1, 0, 0, -5),
          leave: s.id,
        },
        {
          ...option(
            "Rebook for week " +
              (holidayWeek(g) - 2) +
              " and pay the change fee",
            -420,
            0,
            -3,
            0,
          ),
          deferred: s.id,
        },
      ],
    };
  if (g.week === 10)
    return {
      department: s.dep,
      title: "Too much on one desk",
      text:
        name +
        " is stressed and has sent the wrong floor plan twice. Their energy is at " +
        Math.round(s.energy) +
        "%. How do you handle the deadline?",
      choices: [
        {
          ...option("Give them a recovery week with cover", -1250, 0, 4, 1),
          leave: s.id,
        },
        option("Drop the next campaign", 0, -3, 2, 0, 0, 6),
        option("Keep the deadline and work late", 0, 1, -5, -1, 0, -9),
      ],
    };
}
export function siteIssue(g: Game): Briefing {
  const person = tired(g);
  const absent = g.team.find((s) => s.off && !s.weeksAway);
  const name = absent ? staffName(absent) : "Your agency supervisor";
  const ops = (
    title: string,
    text: string,
    ...choices: Briefing["choices"]
  ) => ({ department: 2, title, text, choices });
  if (g.phase === "build") {
    const late = g.business.freight;
    if (g.day === 1 && late)
      return ops(
        "The delayed freight has arrived",
        late +
          " loads moved to this morning are blocking the loading dock. Two stand builders are already waiting for their materials.",
        option("Book a second forklift crew", -1850 - 120 * late, 0, 1, 1),
        option("Ask the crew to work late", 0, 0, -3, -1, 0, -9),
        option("Move smaller stands to tomorrow", 0, 0, 0, -4),
      );
    if (g.day === 1)
      return ops(
        "The loading dock is double-booked",
        "Two stand builders have the same delivery slot. One needs four hours to unload. What do you tell them?",
        option("Book a second dock for the build", -1800, 0, 2, 2),
        option("Stagger deliveries into the evening", 0, 0, -2, 0, 0, -9),
      );
    const dock = g.rulings.find((r) => r.stage === "Build-up · Day 1 of 3");
    if (g.day === 2)
      return ops(
        "A sick call before the shift",
        name +
          " is off sick. The contractors need someone to sign off the stands. " +
          (dock?.choice === 2
            ? "The smaller stands still need building."
            : dock?.choice === 1
              ? "Last night’s deliveries ran late and the crew is tired."
              : dock?.title === "The delayed freight has arrived"
                ? "The extra forklift crew cleared yesterday’s backlog."
                : "The spare dock is keeping deliveries moving."),
        option("Hire an experienced supervisor", -1250, 0, 2, 2),
        option("Cover it yourself and postpone the tour", 0, -2, 0, -1),
        option("Split the checks across the crew", 0, 0, -3, 0, 0, -8),
      );
    if (
      g.rulings.find((r) => r.stage === "Build-up · Day 2 of 3")?.choice === 2
    )
      return ops(
        "Three stands missed sign-off",
        "The shared checklist has gaps. The builders are leaving and doors open tomorrow.",
        option("Pay for a full recheck tonight", -2100, 0, 1, 2),
        option("Delay entry for a morning recheck", 0, -4, 0, -2),
      );
  }
  if (
    g.planningWeeks === 26 &&
    g.phase === "open" &&
    g.day === 1 &&
    g.period === 1
  ) {
    if (g.season === "Autumn")
      return ops(
        "Rain at the main entrance",
        "A downpour is soaking the queue. The covered loading hall is available until the first demonstrations start.",
        option("Open a staffed indoor check-in", -1700, 4, 1, 2),
        option("Send hosts out with umbrellas", -450, 1, -1, 1, 0, -4),
        option("Offer later entry slots", 0, -2, 2, -1),
      );
    return ops(
      "An outdoor pop-up",
      "A sunny morning has drawn a crowd to the plaza. A local maker offers to run a live demonstration outside the doors.",
      option("Hire a stage and invite the crowd", -2200, 5, 0, 1),
      option("Bring the demonstration inside", 0, 2, -2, -1, 0, -5),
      option("Keep the plaza for arrivals", 0, 0, 2, 1),
    );
  }
  if (g.season === "Autumn" && g.phase === "close" && g.period === 1)
    return ops(
      "Can we reuse the displays?",
      "The Spring team wants to keep the modular displays. The last collection van leaves in an hour.",
      option("Book overnight storage and a van", -2400, 0, 2, 3),
      option("Donate them to the local college", -620, 0, 3, 1),
      option("Have the crew pack them by midnight", 0, 0, -4, 2, 0, -10),
    );
  if (g.phase === "open" && g.day === 1 && g.period === 1)
    return ops(
      "The queue reaches the street",
      "A coach party has arrived before its slot. " +
        (g.team.some((s) => s.energy < 55)
          ? "The desk team is running on fumes."
          : "Your hosts are ready at the doors."),
      option("Open a staffed express lane", -1450, 3, 1, 2),
      option("Move floor hosts to registration", 0, 1, -2, -2, 0, -6),
      option("Keep the timed slots", 0, -3, 1, 0),
    );
  if (g.phase === "open" && g.day === 2 && g.period === 1 && person)
    return ops(
      "A missed break",
      staffName(person) +
        " feels overwhelmed after yesterday’s rush. " +
        (person.energy < 60
          ? "They have asked to leave the floor."
          : "They need someone to take the radio."),
      { ...option("Book relief for the day", -850, 0, 3, 1), leave: person.id },
      option("Rotate the desk and shorten tours", 0, -1, 2, -1, 0, 4),
    );
  if (g.phase === "close" && g.period === 1)
    return ops(
      "The removal crew hasn’t arrived",
      "The last visitor has left. The hall must be clear by midnight. Who takes the late shift?",
      option("Hire a replacement crew", -2800, 0, 3, 2),
      option("Pay the venue for another morning", -1600, 0, 1, -1),
      option("Ask the team to stay", 0, 0, -6, -2, 0, -14),
    );
  if (g.phase === "post") {
    if (g.period === 1)
      return ops(
        "What does the team need?",
        (g.rulings.find((r) => r.stage === "Breakdown · Pack down")?.choice ===
        2
          ? "Your team worked until midnight. "
          : "The venue has signed off the hall. ") +
          (person
            ? staffName(person) +
              " has " +
              Math.round(person.energy) +
              "% energy left. "
            : "") +
          "Exhibitors are already asking for their reports.",
        option(
          "Bring in cover and give everyone a day off",
          -1750,
          0,
          6,
          1,
          0,
          15,
        ),
        option("Hold a short debrief and stagger rest", 0, 0, 3, -1, 0, 7),
        option("Finish the reports today", 0, 0, -4, 3, 0, -6),
      );
    return {
      ...ops(
        "How should we handle renewals?",
        "Several exhibitors want first refusal on their stands. Sales can call today or wait until the feedback survey is in.",
        option("Run a personal follow-up campaign", -2100, 0, 0, 3),
        option("Send the survey and wait", 0, 0, 2, 1),
        option("Push for immediate commitments", 0, 0, -3, -5),
      ),
      department: 0,
    };
  }
  const pool = cards.flatMap((c, i) =>
    eligible(g, c) &&
    !g.rulings.some((r) => r.title === c.title) &&
    (g.phase !== "close" || [60, 61, 62, 63].includes(i)) &&
    (g.phase !== "close" || c.choices.every((x) => !x.visitors))
      ? [i]
      : [],
  );
  const id = pool[(g.seed + 31 * g.day + g.period) % pool.length];
  if (id === undefined)
    return ops(
      "A missing delivery receipt",
      "The venue needs a signed inventory before releasing the deposit.",
      option("Pay for an audit", -700, 0, 1, 1),
      option("Reconcile the records in-house", 0, 0, -2, 0, 0, -4),
    );
  return request(id, 2);
}
export function advanceStage(g: Game) {
  if (!["build", "open", "close", "post"].includes(g.phase) || !resolved(g))
    return;
  if (g.simple) {
    if (g.phase === "close" || g.phase === "post") {
      settle(g);
      return;
    }
    g.phase = g.phase === "build" ? "open" : "close";
    g.day = 1;
    g.period = 1;
    log(g, stage(g));
    return;
  }
  if (g.phase !== "build" && g.period === 1) g.period = 3;
  else if (g.phase === "post") {
    settle(g);
    return;
  } else {
    for (const s of g.team) {
      if (s.wait || s.weeksAway) continue;
      s.energy = clamp(
        s.energy +
          (s.off
            ? 26
            : -4 + energyEffect(s.profile) + energyEffect(g.director.profile)),
      );
      s.off = false;
      s.away = "";
    }
    g.period = 1;
    if (g.phase === "build") {
      if (++g.day === 2) absence(g, "Off sick");
      if (g.day > 3) {
        g.phase = "open";
        g.day = 1;
      }
    } else if (g.phase === "open") {
      if (++g.day > g.days) {
        g.phase = "close";
        g.day = 1;
      }
    } else {
      g.phase = "post";
      g.day = 1;
    }
  }
  log(g, stage(g));
  roundState(g);
}
