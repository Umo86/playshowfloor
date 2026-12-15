import type { Game } from "../engine/game.ts";
import { cards, type Card } from "./cards.ts";
export type Option = Card["choices"][number] & {
  sales?: number;
  leave?: number;
  deferred?: number;
  energy?: number;
  outcome?: string;
  renew?: boolean;
};
export type Briefing = {
  kind?: "programme" | "suppliers";
  title: string;
  text: string;
  department: number;
  hr?: number;
  source?: string;
  detail?: string;
  choices: Option[];
};
export function option(
  label: string,
  cash: number,
  visitors: number,
  mood: number,
  score: number,
  sales = 0,
  energy = 0,
): Option {
  return { label, cash, visitors, mood, score, sales, energy };
}
export const kickoff: Briefing = {
  department: 0,
  title: "What should we tackle first?",
  text: "The hall is booked. Sales wants a launch push, Marketing wants buyers in the room and Operations would like everyone to read the same floor plan. You have time for one priority.",
  choices: [
    option("Give Sales a four-week head start", -3500, 0, 0, 0, 20, -4),
    option("Invite buyers to a preview", -5200, 6, 0, 0),
    option("Run a team planning day", -900, 0, 5, 2, 0, 4),
  ],
};
export function seasonBrief(g: Game): Briefing {
  const intro = g.returning
    ? g.returning + " exhibitors are back. "
    : g.career.at(-1)?.finished
      ? "Every pitch is open again. "
      : "Your last show closed early. ";
  if (g.season === "Autumn")
    return {
      title: "The autumn buying season",
      department: 0,
      text:
        intro +
        "Retail buyers want to place orders before winter. Do you spend the first four weeks filling the hall or give the buyers an exclusive preview?",
      choices: [
        option("Run a four-week sales drive", -4500, 0, -1, 0, 24, -4),
        option("Host a buyer preview", -6200, 5, 1, 3),
        option("Match buyers to exhibitors in-house", 0, 1, 0, 1, 0, -6),
      ],
    };
  return {
    title: "A fresh start for Spring",
    department: 1,
    text:
      intro +
      "A city festival overlaps our campaign. Its organisers have offered us a spot on their programme. Where should the team focus?",
    choices: [
      option("Sponsor the festival shuttle", -6800, 8, 1, 0),
      option("Sell joint stands for four weeks", -2400, 0, 0, 1, 18),
      option("Run our own local preview", 0, 2, -1, 0, 0, -7),
    ],
  };
}
export const followUps: Briefing[] = [
  {
    department: 0,
    title: "A promise from Sales",
    text: "Your sales push got a response. A supplier will bring its whole buying team if you cover travel. The sales executive has already sent train times.",
    choices: [
      option("Cover the train fares", -1250, 3, 2, 1),
      option("Set up a video introduction", 0, 0, -1, 1),
    ],
  },
  {
    department: 1,
    title: "The preview is full",
    text: "Your buyer invitation has worked. The venue can open another room, or the team can run the same preview twice.",
    choices: [
      option("Take the extra room", -1850, 3, 1, 0),
      option("Ask the team to run two sessions", 0, 2, -2, 0, 0, -6),
    ],
  },
  {
    department: 2,
    title: "A queue in the wrong place",
    text: "The planning day revealed a bottleneck at registration. Pat has marked it on the plan in permanent ink. Twice.",
    choices: [
      option("Fund a second check-in desk", -1700, 2, 0, 3),
      option("Stagger the invitations", 0, -1, 2, 1),
    ],
  },
];
export const finalBrief: Briefing = {
  department: 2,
  title: "The last rehearsal",
  text: "The team can stay late for one final run-through. Pat thinks the signs are fine. Pat is also standing beneath an upside-down arrow.",
  choices: [
    option("Bring in a fresh crew", -2400, 0, 2, 3),
    option("Ask the team to stay", 0, 0, -3, 2, 0, -8),
    option("Send everyone home to rest", 0, -1, 2, -1, 0, 8),
  ],
};
export const schedule: Record<number, [number, number][]> = {
  48: [[66, 0]],
  44: [[2, 1]],
  40: [[67, 0]],
  32: [[68, 2]],
  26: [
    [89, 0],
    [86, 2],
    [69, 1],
  ],
  20: [
    [81, 0],
    [70, 1],
  ],
  16: [
    [77, 1],
    [71, 2],
  ],
  12: [
    [80, 1],
    [72, 0],
  ],
  8: [
    [84, 2],
    [6, 2],
  ],
  5: [[74, 1]],
  3: [
    [0, 0],
    [76, 1],
  ],
};
export function request(id: number, department: number): Briefing {
  return { ...cards[id], department };
}
export const boostWeeks = 4;
