import { option, type Briefing } from "../data/briefings.ts";
import { types } from "../data/config.ts";
import { staffName, type Game } from "./game.ts";

// Partners run the catering and ticketing. Only the organiser's agreed net
// fee changes hands here. Main show admission is settled at the doors.
const trade = [
  {
    title: "Buyer breakfast",
    pitch: "pair buyers with suppliers over breakfast",
    host: "Trestlewick Coffee",
    fee: 4200,
    turnout: 3,
    score: 4,
    work: 5,
  },
  {
    title: "Pitch in a minute",
    pitch: "give ten start-ups a minute each to win a buyer",
    host: "Stickleford Capital",
    fee: 5500,
    turnout: 4,
    score: 2,
    work: 6,
  },
  {
    title: "After-hours mixer",
    pitch: "keep the hall open for an evening of introductions",
    host: "Cork & Curlew",
    fee: 7600,
    turnout: 3,
    score: 3,
    work: 8,
  },
  {
    title: "Meet the makers",
    pitch: "run small group tours of working demos",
    host: "Benchwick Trade Press",
    fee: 3200,
    turnout: 2,
    score: 5,
    work: 4,
  },
];

const publicEvents = [
  {
    title: "Family discovery trail",
    pitch: "hide clues around the stands for families to collect",
    host: "Little Wicket Books",
    fee: 2100,
    turnout: 5,
    score: 2,
    work: 6,
  },
  {
    title: "Twilight preview",
    pitch: "open an evening preview with live music",
    host: "Lanternby Radio",
    fee: 4600,
    turnout: 6,
    score: 2,
    work: 9,
  },
  {
    title: "Ask the experts",
    pitch: "book short advice sessions with exhibitors",
    host: "The Bramley Post",
    fee: 2500,
    turnout: 3,
    score: 4,
    work: 4,
  },
  {
    title: "Best in show",
    pitch: "let visitors vote for their favourite stand",
    host: "Blue Rosette Press",
    fee: 3400,
    turnout: 4,
    score: 3,
    work: 5,
  },
];

export function sideEventBrief(g: Game): Briefing {
  const available = g.team.filter(
    (s) => s.dep === 1 && !s.off && !s.wait && !s.weeksAway,
  );
  const manager = available.find((s) => s.role === 1) ?? available[0];
  const sender = manager ? staffName(manager) : "The event partner";
  const ideas = types[g.type].public ? publicEvents : trade;
  // Each new edition also advances its seed by 971. Move one idea forward.
  const idea = ideas[(g.seed + 2 * g.edition) % ideas.length];
  return {
    kind: "programme",
    department: 1,
    source: "Marketing",
    title: idea.title,
    text:
      sender +
      " wants to " +
      idea.pitch +
      ". " +
      idea.host +
      " pays a fixed fee after costs.",
    choices: [
      {
        ...option(
          "Run the event",
          idea.fee,
          idea.turnout,
          0,
          idea.score,
          0,
          -idea.work,
        ),
        outcome:
          "+" +
          idea.turnout +
          "% turnout · +" +
          idea.score +
          " service · −" +
          idea.work +
          " team energy",
      },
      {
        ...option("Stick to the main show", 0, 0, 0, 0),
        outcome: "Keep the team fresh and pass on the fee.",
      },
    ],
  };
}
