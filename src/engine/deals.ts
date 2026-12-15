import { type Game, log, money } from "./game.ts";
import { offers, editions, type Edition } from "../data/editions.ts";
export function sell(g: Game, i: number, edition: Edition) {
  const offer = offers[i];
  if (
    !offer ||
    !editions[edition].commercial ||
    g.phase !== "plan" ||
    g.deals.includes(i) ||
    g.regs < offer.minimum ||
    g.lastDeal === g.week
  )
    return false;
  g.deals.push(i);
  g.lastDeal = g.week;
  money(g, offer.fee);
  money(g, -offer.cost);
  if (i === 2 || i === 4)
    g.team
      .filter((s) => s.dep === (i === 2 ? 2 : 1))
      .forEach((s) => (s.energy = Math.max(0, s.energy - 12)));
  if (i !== 0) g.bonus -= offer.penalty;
  log(
    g,
    offer.partner +
      " · " +
      offer.title +
      " signed. Net £" +
      (offer.fee - offer.cost).toLocaleString("en-GB") +
      ".",
  );
  return true;
}
