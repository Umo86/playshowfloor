import type { Scenario } from "./incidents.ts";
import * as Ops from "./ops.ts";
import * as S from "./simulation.ts";
import type { Career } from "./simulation.ts";

// Confirm the signed line, not just the selected package. A quote is not an order.
function order(g: Career, service: number) {
  const o = g.ops.orders[service];
  return o && g.ledger.some((r) => r.key === o.invoice && r.value < 0)
    ? o
    : undefined;
}

function charge(g: Career, id: string, label: string, amount: number) {
  if (amount > 0 && S.post(g, id, label, -amount)) Ops.recordOpsExpense(g, id);
}

// The fascia is supplied in two-metre panels. Reprint the affected stand's
// front edge, not every sign in the hall or a random number of panels.
function artwork(g: Career) {
  const signage = order(g, 1);
  if (
    g.phase !== 1 ||
    !signage?.checked ||
    g.ops.cases.some((c) => c.kind === "signs")
  )
    return;
  const stand = S.sold(g).find((s) => s.kind !== 1);
  if (!stand) return;
  const panels = Math.ceil(stand.w / 2);
  return {
    stand,
    panels,
    total: 45 * panels + 280,
    supplier: signage.supplier,
  };
}

function rigging(g: Career) {
  if (g.phase > 1 || !order(g, 0)) return;
  // The widest approved fascia leaves the least clearance for flown signage.
  return S.sold(g)
    .filter((s) => s.w >= 4)
    .sort((a, b) => b.w - a.w || a.id - b.id)[0];
}

const duplicateKey = "security-repeat-shift";
const creditKey = "security-repeat-refund";

// The credit belongs to the mistaken extra only. Neither paying the original
// security contract nor amending the supplier name can issue another refund.
export function vendorFollowup(g: Career) {
  if (!g.incidents.duplicateDue || g.elapsed < g.incidents.duplicateDue) return;
  g.incidents.duplicateDue = 0;
  const security = order(g, 2);
  const { owner, execution } = Ops.opsPerformance(g);
  if (
    !security ||
    g.ops.credits.some((c) => c.id === creditKey) ||
    !g.ops.extras.includes(duplicateKey)
  )
    return;
  if (security.checked && execution > 0) {
    if (Ops.creditOps(g, creditKey, duplicateKey, 900))
      S.log(
        g,
        security.supplier +
          " refunded £900. Operations matched the delivery sheet to the security order.",
        owner,
      );
  } else {
    S.log(
      g,
      security.supplier +
        " · £900 credit missed. " +
        (security.checked
          ? "Nobody in Operations was available to file the claim."
          : "The delivery sheet was still unsigned.") +
        " Match the order before paying next time.",
      owner,
    );
  }
}

function registration(g: Career) {
  const desk = order(g, 3);
  if (!desk || g.phase !== 2 || g.hour >= 17 || g.registrations <= 0) return;
  const spare = desk.tier >= 1;
  // Queue time affects only expected arrivals while the desk is down. Half
  // the affected visitors wait it out. The others leave without a ticket.
  const minutes = spare ? 15 : 45;
  const turnout = Math.min(
    1,
    Math.max(
      0,
      0.32 + g.quality * 0.005 + S.capacity(g, 1) * 0.04 + g.heat * 0.002,
    ),
  );
  const arrivals = Math.round(
    Math.round(g.registrations * turnout) / (8 * g.days),
  );
  if (!arrivals) return;
  const loss = Math.min(
    arrivals,
    Math.max(1, Math.round((arrivals * minutes) / 120)),
  );
  return { spare, minutes, loss, supplier: desk.supplier };
}

export const vendorCases: Record<
  "artwork" | "rigging" | "duplicate" | "equipment",
  Scenario
> = {
  artwork: {
    question(g) {
      const job = artwork(g);
      if (!job) return;
      const { stand, panels, total, supplier } = job;
      return [
        1,
        "Artwork missed the cut-off",
        stand.firm +
          " sent a new logo for S" +
          stand.id +
          " after print approval. " +
          supplier +
          " needs " +
          panels +
          " × £45 for the " +
          stand.w +
          " m frontage plus one £280 courier.",
        [
          ["Replace changed panels · " + S.money(total), total, 0],
          ["Use digital directions only · −2 quality", 0, -2],
        ],
      ];
    },
    resolve(g, n) {
      const job = artwork(g)!;
      if (n === 0) {
        charge(
          g,
          "late-artwork",
          job.supplier + " · S" + job.stand.id + " panels and courier",
          job.total,
        );
        return (
          "S" +
          job.stand.id +
          " · " +
          job.panels +
          " replacement panels delivered for " +
          S.money(job.total) +
          ". Confirm logos before print approval."
        );
      }
      g.quality -= 2;
      return (
        "S" +
        job.stand.id +
        " · Digital directions updated, but the fascia is out of date. Quality −2."
      );
    },
  },
  rigging: {
    question(g) {
      const stand = rigging(g);
      if (!stand) return;
      return [
        1,
        "The overhead sign won’t fit",
        stand.firm +
          " booked a " +
          stand.w +
          " m stand at S" +
          stand.id +
          ". The approved drawing leaves too little clearance. Only the venue’s riggers can move the hanging points tonight.",
        [
          ["Revise the drawing · £350 · smaller sign, −1 quality", 350, -1],
          ["Keep the design · £1,800 venue night shift", 1800, 0],
        ],
      ];
    },
    resolve(g, n) {
      const stand = rigging(g)!;
      const price = n === 0 ? 350 : 1800;
      const label = n === 0 ? "Rigging redesign" : "Venue rigging night shift";
      charge(g, "rigging-clearance", label + " · S" + stand.id, price);
      if (n === 0) g.quality--;
      return (
        label +
        " · S" +
        stand.id +
        " · " +
        S.money(price) +
        ". Check clearances before the drawing is approved."
      );
    },
  },
  duplicate: {
    question(g) {
      const security = order(g, 2);
      if (
        !security ||
        g.phase !== 1 ||
        g.day !== 2 ||
        g.ledger.some((r) => r.key === duplicateKey)
      )
        return;
      const { owner } = Ops.opsPerformance(g);
      return [
        1,
        "Has this shift been invoiced twice?",
        security.supplier +
          " added a £900 gate shift to our " +
          S.money(security.price) +
          " order. We can check it now or pay and claim tomorrow at 09:00. A credit needs Operations cover and a signed delivery sheet.",
        [
          [
            owner >= 0
              ? "Match the order now · 1 hour of Operations time"
              : "Julie checks it · less floor time, −1 quality",
            0,
            owner >= 0 ? 0 : -1,
          ],
          ["Pay £900 and request a credit", 900, 0],
        ],
      ];
    },
    resolve(g, n) {
      const security = order(g, 2)!;
      if (n === 0) {
        const { owner } = Ops.opsPerformance(g);
        if (owner >= 0) g.peopleState.roster[owner].busy = 1;
        else g.quality--;
        return (
          security.supplier +
          " · Gate shift already on the order. £900 duplicate rejected before payment."
        );
      }
      charge(
        g,
        duplicateKey,
        security.supplier + " · disputed gate shift",
        900,
      );
      g.incidents.duplicateDue = g.elapsed + 24 - g.hour + 9;
      return (
        "Paid " +
        security.supplier +
        " £900 under dispute. Keep Operations staffed and verify delivery by build day 3 at 09:00."
      );
    },
  },
  equipment: {
    question(g) {
      const desk = registration(g);
      if (!desk) return;
      return [
        1,
        "Registration scanner offline",
        desk.supplier +
          " reports a scanner failure. " +
          (desk.spare
            ? "Our contract includes a spare."
            : "There’s no spare on our single shift.") +
          " A " +
          desk.minutes +
          " minute delay could cost " +
          desk.loss +
          " visits" +
          (g.ticket
            ? " and " + S.money(desk.loss * g.ticket) + " in tickets"
            : "") +
          ".",
        [
          [
            desk.spare
              ? "Install the spare · 15 minutes"
              : "Check badges by hand · 45 minutes",
            0,
            0,
          ],
          ["Hire an express lane now · £750", 750, 0],
        ],
      ];
    },
    resolve(g, n) {
      const desk = registration(g)!;
      if (n === 0) {
        g.incidents.queueLoss += desk.loss;
        return (
          (desk.spare ? "Contracted spare" : "Manual checks") +
          " · " +
          desk.minutes +
          " minute delay. Expect " +
          desk.loss +
          " fewer visitors this hour."
        );
      }
      charge(
        g,
        "registration-hire",
        desk.supplier + " · emergency registration lane",
        750,
      );
      return "Express check-in opened for £750. Test scanners before opening to avoid a last-minute hire.";
    },
  },
};
