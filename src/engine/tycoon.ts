import { midpoint } from "./calendar.ts";
import { listed, overlaps } from "./layout.ts";
import { bookListing } from "./game.ts";
import { venues } from "../data/venues.ts";
import { exhibitorName } from "../data/people.ts";
import { skillFor, leadership } from "./personality.ts";
import { types } from "../data/config.ts";
import { capacity, random } from "./formulas.ts";
import { money, log, power, sold, type Game } from "./game.ts";
import { arrange, lane, width } from "./plan.ts";

export const packages = [
  {
    name: "Stand",
    k: 0,
    cost: 520,
    benefit: "Next sale here · +£950 fit-out fee",
  },
  {
    name: "Sales hub",
    k: 10,
    cost: 3200,
    benefit: "Extra stand lead each week",
  },
  { name: "Stage", k: 2, cost: 4200, benefit: "+3% turnout per level" },
  { name: "Café", k: 3, cost: 2500, benefit: "+£180 a week per level" },
  { name: "Garden", k: 6, cost: 1500, benefit: "+2 exhibitor score per level" },
];
export const level = (g: Game, k: number) =>
  g.items.find((a) => a.k === k && a.level)?.level ?? 0;
export const sellers = (g: Game) =>
  g.team.filter((s) => s.dep === 0 && power(s) > 0);
export const goal = (g: Game) => [5, 15, 35, 65, 100, 150, 220, 300][g.growth];
function reward(g: Game) {
  const target = goal(g);
  if (!target || g.stands.length < target) return;
  g.growth++;
  const bonus = 2000 * g.growth;
  money(g, bonus);
  g.floorIncome += bonus;
  log(g, target + " stands · Growth award +£" + bonus.toLocaleString("en-GB"));
}
export function expansion(g: Game) {
  const venue = venues[g.venue];
  const price = 1000 * venue.rate * (4 + g.days);
  const deposit =
    price * (g.week >= midpoint(g) ? 0.25 : g.week >= 6 ? 0.5 : 1);
  return { deposit, price, room: g.gross + 1000 <= venue.size };
}
export function expand(g: Game) {
  const { room, deposit } = expansion(g);
  if (!room || g.phase !== "plan" || g.cash < deposit) return false;
  g.items = arrange(g);
  // Extend the grid in aisle-sized increments, bounded by the leased area.
  g.wing = Math.max(
    g.wing,
    Math.min(
      width(g) + 4,
      4 * Math.ceil(Math.sqrt((g.gross + 1000) / 15) / 3) + 1,
    ),
  );
  g.gross += 1000;
  g.paidHire += deposit;
  money(g, -deposit);
  log(g, "Added 1,000 sqm · 480 sqm more to sell");
  return true;
}
export function install(g: Game, k: number, x?: number, z?: number) {
  const p = packages.find((p) => p.k === k);
  if (!p || (g.customPlan && k === 0) || g.phase !== "plan") return false;
  const current = level(g, k),
    cost = p.cost * (current + 1);
  if (current >= 3 || g.cash < cost) return false;
  const items = arrange(g),
    existing = items.find((a) => a.k === k && a.level);
  if (existing) existing.level = current + 1;
  else {
    if (
      x === undefined ||
      z === undefined ||
      !Number.isInteger(x) ||
      !Number.isInteger(z) ||
      lane(width(g), x, z) ||
      items.some((a) => overlaps(a, { x, z, k, id: -999, r: 0 }))
    )
      return false;
    if (k === 0) {
      if (
        items.some((a) => a.id < -100 && a.k === 0) ||
        capacity(g.gross) - sold(g) < 9
      )
        return false;
      items.push({ x, z, k, id: -500, r: 0 });
    } else items.push({ x, z, k, id: -500 - k, r: 0, level: 1 });
  }
  g.items = items;
  money(g, -cost);
  g.floorCost += cost;
  if (k === 2) g.reach += 3;
  if (k === 6) g.bonus += 2;
  log(g, p.name + " · Level " + (current + 1));
  return true;
}
export function autoSite(g: Game, k: number) {
  const items = arrange(g),
    n = width(g);
  for (let z = n - 2; z > 0; z--)
    for (let x = 1; x < n - 1; x++) {
      if (
        !lane(n, x, z) &&
        !items.some((a) => overlaps(a, { x, z, k, id: -999, r: 0 }))
      )
        return install(g, k, x, z);
    }
  return false;
}
export function liveSales(g: Game, clock = g.clock) {
  if (g.phase !== "plan") return;
  const team = sellers(g),
    available = capacity(g.gross) - sold(g);
  const slots = [6, 15, 24, 33].slice(0, 1 + level(g, 10));
  if (
    !team.length ||
    (!g.customPlan && available < 9) ||
    clock < (slots[g.leads] ?? Infinity)
  )
    return;
  // One draw per lead, independent of animation speed and time spent in the builder.
  const buyer = random(g.seed + g.week * 331 + g.leads * 811)();
  const rep = team[g.leads % team.length];
  const ability = rep.covered ? power(rep) : skillFor(rep);
  const skill = ability * leadership(g, 0);
  const fit = (ability - rep.skill) / 200 + (leadership(g, 0) - 1) / 2;
  const ceiling =
    Math.min(2.5, (1.25 + 1.25 * buyer ** 4) * (1 + fit)) *
    types[g.type].reference;
  if (g.customPlan && !g.items.some(listed)) return;
  if (g.customPlan) {
    g.leads++;
    if (bookListing(g, ceiling)) reward(g);
    else log(g, "A buyer passed on price. Review the remaining rates.");
    return;
  }
  if (g.price > ceiling) {
    g.leads++;
    log(g, "A buyer passed on price. Review your rate in Finance.");
    return;
  }
  let id = g.offset++;
  while (g.stands.some((a) => a.id === id)) id = g.offset++;
  const size = Math.min(available, skill >= 70 ? 18 : 12);
  const value = Math.round(g.price * size);
  g.stands.push({ id, size, value, shell: true, paid: g.week <= 12 });
  fillPlot(g);
  g.leads++;
  const paid = value * (g.week <= 12 ? 1 : 0.25);
  money(g, paid);
  log(
    g,
    exhibitorName(id, g.type) +
      " booked " +
      size +
      " sqm · +£" +
      paid.toLocaleString("en-GB"),
  );
  reward(g);
}
export function fillPlot(g: Game) {
  if (g.customPlan || !g.items.some((a) => a.id === -500)) return;
  const placed = arrange(g);
  if (placed.some((a) => a.id === -500)) return;
  g.items = placed;
  money(g, 950);
  g.floorIncome += 950;
  log(g, "Stand fit-out paid · +£950");
}
export function income(g: Game) {
  while (g.leads <= level(g, 10)) {
    const n = g.leads;
    liveSales(g, 39);
    if (g.leads === n) break;
  }
  const cash = 180 * level(g, 3);
  if (cash) {
    money(g, cash);
    g.floorIncome += cash;
  }
  reward(g);
}
