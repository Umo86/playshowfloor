import { option, type Briefing } from "../data/briefings.ts";
import { type Game, log, staffName } from "./game.ts";
import { support, workStyle } from "./personality.ts";

// Conduct cases use the same paused, once-per-week decision flow as show briefings.
export function conductCase(g: Game): Briefing | undefined {
  const director = g.director.pressure === 100;
  const person = director
    ? undefined
    : g.team.find((s) => s.pressure === 100 && !s.wait && !s.off);
  if (!director && !person) return;
  const id = person?.id ?? -1;
  const name = person ? staffName(person) : g.player;
  const warned = (person ?? g.director).warned;
  const department = person?.dep ?? 3;
  const first = [
    "claimed a colleague’s sale to reach their own target. The exhibitor has the original quote.",
    "cut a colleague out of a campaign presentation and claimed all the credit.",
    "shouted at a contractor in front of the crew after a delivery delay.",
    "kept changing deadlines after hours and shut down objections in a meeting.",
  ];
  const repeat = [
    "pressured a new starter to hand over three promising leads.",
    "blamed a junior colleague in a client meeting for a mailing they had signed off themselves.",
    "cancelled the crew’s agreed breaks to catch up with the build schedule.",
    "asked the team to work another weekend and threatened to replace anyone who objected.",
  ];
  const incident =
    (director ? "You" : name) + " " + (warned ? repeat : first)[department];
  const coaching = {
    ...option(
      warned
        ? "Accept a supervised improvement plan"
        : "Arrange mediation and coaching",
      warned ? -4800 : -1600,
      0,
      3,
      0,
    ),
    outcome: "Rebalance traits towards empathy and composure. Clear the case.",
  };
  const action = warned
    ? {
        ...option(
          director
            ? "Accept dismissal and appoint a new director"
            : "Dismiss " + name,
          director ? -8000 : -(person!.pay / 13),
          0,
          2,
          director ? -3 : 0,
        ),
        outcome: director
          ? "Choose a new director. Keep your team, floor plan and bookings."
          : "Four weeks of notice. This person leaves the team for this edition.",
      }
    : {
        ...option(
          director ? "Accept a formal warning" : "Issue a written warning",
          0,
          0,
          -3,
          0,
        ),
        outcome:
          "Keep the current skills. A repeat incident can lead to dismissal.",
      };
  return {
    title: warned ? "HR hearing · " + name : "HR complaint · " + name,
    hr: id,
    department,
    text:
      (person?.customName
        ? name + " has asked for support after repeated deadline clashes."
        : incident) +
      " HR has spoken to everyone involved. " +
      (warned
        ? "There’s already a written warning on file. The board needs a decision."
        : "How should we respond?"),
    choices: [coaching, action],
  };
}

export function removeStaff(g: Game, id: number) {
  g.team = g.team.filter((s) => s.id !== id);
  for (const colleague of g.team) delete colleague.bonds[id];
  g.dismissed.push(id);
}
export function handleCase(g: Game, id: number, choice: number) {
  const person = g.team.find((s) => s.id === id);
  const target = id === -1 ? g.director : person;
  if (!target) return;
  if (person) person.over = 0;
  if (choice === 0) {
    support(target);
    if (person)
      person.note = "Agreed a new approach to deadlines with the team.";
  } else if (!target.warned) {
    target.warned = true;
    target.pressure = 0;
    if (person)
      person.note =
        "Written warning on file. The next incident goes to a hearing.";
  } else if (person) {
    removeStaff(g, id);
    log(
      g,
      staffName(person) +
        " left after an HR hearing. Recruit a replacement in Team.",
    );
  } else {
    log(
      g,
      g.player +
        " was dismissed by the board. The show continues under new management.",
    );
    g.replacement = true;
    g.running = false;
    g.step = 0;
    g.director = workStyle();
    g.player = "";
    g.pronouns = "";
    g.bio = "";
    g.face = "";
    g.avatar = [1, 2, 2, 2, 1, 2, 0, 0, 2, 1, 7, 0];
  }
}
