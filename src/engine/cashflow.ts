import {
  type Game,
  money,
  log,
  roundState,
  venuePayment,
  budgetPayment,
} from "./game.ts";
import { runningCosts, total } from "./accounts.ts";
import { midpoint } from "./calendar.ts";
import { level } from "./tycoon.ts";

// A conservative planning view. Only signed stand balances and existing café
// receipts are included. No new sales, decisions or final settlement assumed.
export function cashOutlook(g: Game) {
  const remaining = g.budgets.map((v, i) => v - g.spent[i]);
  let balance = g.cash,
    low = g.cash,
    lowWeek = 0;
  let regular = 0,
    delayed = 0;
  for (const s of g.stands)
    if (!s.paid) {
      if (s.id === g.business.invoice) delayed += s.value * 0.75;
      else regular += s.value * 0.75;
    }
  const cafe = 180 * level(g, 3);
  const next = g.week >= midpoint(g) ? midpoint(g) : g.week >= 6 ? 6 : 0;
  for (let w = g.week; w > 0; w--) {
    balance -= total(runningCosts(g, g.week - w)) + venuePayment(g, w);
    remaining.forEach((v, i) => {
      const amount = budgetPayment(v, i, w);
      balance -= amount;
      remaining[i] -= amount;
    });
    if (w === 12) balance += regular;
    if (w === g.business.due) balance += delayed;
    balance += cafe;
    if (balance < low) {
      low = balance;
      lowWeek = w;
    }
  }
  return { low, lowWeek, regular, delayed, next, bill: venuePayment(g, next) };
}

export function earlyOffer(g: Game) {
  if (
    g.phase !== "plan" ||
    g.week <= 12 ||
    g.business.earlyDiscount ||
    g.business.call
  )
    return;
  const group = g.stands.filter((s) => !s.paid && s.value >= 1).slice(0, 5);
  if (!group.length) return;
  const rows = group.map((s) => ({
    stand: s,
    discount: Math.round(s.value * 0.75 * 0.02 * 100) / 100,
  }));
  const discount = rows.reduce((v, r) => v + r.discount, 0);
  const receipt = group.reduce((v, s) => v + s.value * 0.75, 0) - discount;
  return { rows, discount, receipt };
}

export function collectEarly(g: Game) {
  const offer = earlyOffer(g);
  if (!offer) return false;
  for (const { stand, discount } of offer.rows) {
    stand.paid = true;
    stand.earlyDiscount = discount;
    stand.value -= discount;
  }
  g.business.earlyDiscount = offer.discount;
  money(g, offer.receipt);
  log(
    g,
    "Early settlement · " +
      offer.rows.length +
      " balances collected · £" +
      Math.round(offer.receipt).toLocaleString("en-GB"),
  );
  roundState(g);
  return true;
}
