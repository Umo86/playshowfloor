import { option, type Briefing, type Option } from "../data/briefings.ts";
import { suppliers } from "../data/people.ts";
import { random } from "./formulas.ts";
import type { Game } from "./game.ts";

export type SupplierQuote = {
  name: string;
  allowance: number;
  lines: { label: string; company: string; cost: number; detail: string }[];
  total: number;
};

const money = (n: number) => "£" + n.toLocaleString("en-GB");
const offer = (
  company: string,
  work: string,
  score = 0,
  mood = 0,
  visitors = 0,
) => ({ company, work, score, mood, visitors });

// The first contractor handles the build. Keep the order stable for saved picks.
const services = [
  {
    label: "Stand build & breakdown",
    budget: () => 36000,
    bids: [
      offer(suppliers.standBuilder, "Single shift", -1),
      offer("Kettlebridge Expo", "Relief crew", 1),
    ],
  },
  {
    label: "Signage",
    budget: () => 8000,
    bids: [
      offer("Flag & Chalk", "Hall signs"),
      offer("Aisle Nine Signs", "Street and hall signs", 0, 0, 1),
    ],
  },
  {
    label: "Security",
    budget: (days: number) => 1500 * (days + 4),
    bids: [
      offer("Westbell Guards", "Door and floor patrols"),
      offer("Gatepath Security", "Extra queue stewards", 1),
    ],
  },
  {
    label: "Event staff",
    budget: (days: number) => 6000 * days,
    bids: [
      offer("Pennant Hosts", "Your team covers breaks", 0, -1),
      offer("Amber Badge Crew", "Break cover included", 0, 2),
    ],
  },
  {
    label: "Cleaning",
    budget: (days: number) => 1250 * (days + 4),
    bids: [
      offer("Bell & Broom", "Nightly clean", -1),
      offer("Tidy Aisle", "Day and night shifts", 1),
    ],
  },
  {
    label: "Audio & video",
    budget: (days: number) => 2500 * (days + 2),
    bids: [
      offer("Larkwire AV", "Stage sound and screens"),
      offer("Bright Fader AV", "Live demo trailers", 0, 0, 1),
    ],
  },
];

function effects(work: string, score: number, mood: number, visitors: number) {
  const signed = (n: number) => (n > 0 ? "+" : "−") + Math.abs(n);
  return [
    work,
    score && "Service " + signed(score),
    mood && "Morale " + signed(mood),
    visitors && "Turnout " + signed(visitors) + "%",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function supplierSelection(
  g: Game,
  picks: number[],
): { quote: SupplierQuote; choice: Option } {
  if (
    picks.length !== services.length ||
    services.some((_, i) => picks[i] !== 0 && picks[i] !== 1)
  )
    throw new RangeError("Choose one company for each service.");

  const roll = random(g.seed + g.edition * 631 + g.venue * 137);
  // A bigger floor needs more crew, but shares the same loading and setup costs.
  const scale = Math.sqrt(g.gross / 5000);
  const round = (n: number) => Math.round(n / 25) * 25;
  let baseline = 0,
    score = 0,
    mood = 0,
    visitors = 0;
  const lines = services.map(({ label, budget, bids }, i) => {
    const planned = round(budget(g.days) * scale);
    const bid = bids[picks[i]];
    const cost = round(
      planned * (picks[i] ? 1.04 + roll() * 0.05 : 0.97 - roll() * 0.04),
    );
    baseline += planned;
    score += bid.score;
    mood += bid.mood;
    visitors += bid.visitors;
    return {
      label,
      company: bid.company,
      cost,
      detail: effects(bid.work, bid.score, bid.mood, bid.visitors),
    };
  });
  // Weekly operations payments already include this allowance. Settle the
  // difference only and never refund more than the player actually allocated.
  const allowance = Math.min(baseline, Math.max(0, Math.floor(g.budgets[1])));
  const total = lines.reduce((sum, line) => sum + line.cost, 0);
  const name = picks.every((pick) => pick === picks[0])
    ? lines[0].company
    : "Custom suppliers";
  return {
    quote: { name, lines, total, allowance },
    choice: {
      ...option(
        name + " · " + money(total),
        allowance - total,
        visitors,
        mood,
        score,
      ),
      outcome: effects(services[0].bids[picks[0]].work, score, mood, visitors),
    },
  };
}

function proposals(g: Game) {
  return [0, 1].map((bid) =>
    supplierSelection(
      g,
      services.map(() => bid),
    ),
  );
}

export function supplierQuotes(g: Game): [SupplierQuote, SupplierQuote] {
  const [first, second] = proposals(g);
  return [first.quote, second.quote];
}

export function supplierBrief(g: Game): Briefing {
  const pair = proposals(g);
  const allowance = pair[0].quote.allowance;
  return {
    kind: "suppliers",
    title: "Who will build the show?",
    department: 2,
    text: allowance
      ? "Operations includes " +
        money(allowance) +
        " for these six jobs. Only the difference changes your cash."
      : "You have no supplier budget. Pay the full quote for all six jobs.",
    choices: pair.map(({ choice }) => choice),
  };
}
