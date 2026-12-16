import type { Scenario } from "./incidents.ts";
import * as S from "./simulation.ts";
import { recordOpsExpense } from "./ops.ts";
import { availability } from "./peopleEvents.ts";

type Career = S.Career;
const pounds = (value: number) => Math.round(value * 100) / 100;
const sponsorNames = [
  "Elmbrook Systems",
  "Brooklane Media",
  "Whittleford Partners",
  "Meadowell Print",
];

// Earlier saves collected some sponsorships in full. An already paid fee
// has no unpaid balance to cancel. Never use mutable invoice labels as IDs.
function sponsor(g: Career) {
  if (
    g.practice ||
    g.step !== 6 ||
    g.phase !== 1 ||
    g.ledger.some((r) => r.key === "branding-removal")
  )
    return;
  for (const index of g.programme) {
    const partner = sponsorNames[index - 5];
    if (!partner) continue;
    const invoice = g.ledger.find((r) => r.key === "deal" + index);
    if (!invoice || invoice.paid <= 0 || invoice.value <= invoice.paid)
      continue;
    const lost = pounds(invoice.value - invoice.paid);
    // A substitute pays less for a last-minute placement. Better Sales
    // coverage and a healthy team can recover a larger share of the loss.
    const replacement = pounds(
      lost * (0.45 + Math.min(0.3, S.capacity(g, 0) * 0.15)),
    );
    return {
      invoice,
      partner,
      lost,
      replacement,
      slot: S.activities[index][0],
    };
  }
}

const sponsorExit: Scenario = {
  question(g) {
    const deal = sponsor(g);
    if (!deal) return;
    const { invoice, partner, lost, replacement, slot } = deal;
    return [
      0,
      "The sponsor walked away",
      partner +
        " cancelled “" +
        slot +
        "” after their signs went up. We keep the " +
        S.money(invoice.paid) +
        " deposit but lose " +
        S.money(lost) +
        ". Removal is £1,100 now either way. A rival wants the space.",
      [
        [
          "Sign Fellgate · " +
            S.money(replacement) +
            " due at close · −3 quality",
          1100,
          -3,
        ],
        ["Withdraw the campaign · protect exhibitor goodwill", 1100, 0],
      ],
    ];
  },
  resolve(g, n) {
    const deal = sponsor(g);
    if (!deal || (n !== 0 && n !== 1)) return "";
    const { invoice, partner, lost, slot, replacement } = deal;
    invoice.value = invoice.paid;
    invoice.label = slot + " · " + partner + " deposit retained";
    S.post(
      g,
      "branding-removal",
      partner + " · remove cancelled branding",
      -1100,
    );
    recordOpsExpense(g, "branding-removal");
    if (n === 0) {
      S.post(
        g,
        "replacement-" + invoice.key,
        "Fellgate · " + slot,
        replacement,
        0,
      );
      g.quality -= 3;
    }
    return (
      partner +
      " cancelled. Lost " +
      S.money(lost) +
      " unpaid. £1,100 removal paid. " +
      (n === 0
        ? "Fellgate owes " +
          S.money(replacement) +
          " at close. Rival branding · −3 quality."
        : "Campaign withdrawn without rival branding.")
    );
  },
};

// An audience mismatch affects paid acquisition only. Conversion from organic
// visitors, existing registrations and money already spent are untouched.
export function adEfficiency(g: Career): number {
  return !g.practice && g.phase === 0 && g.incidents?.adStatus === 1 ? 0.25 : 1;
}

// Sample each day's audience once, independently of other random streams.
// Only campaigns with past spend and a genuinely funded next slot can fail.
export function commercialFollowup(g: Career) {
  if (
    !g.incidents ||
    g.incidents.adStatus !== 0 ||
    g.step !== 6 ||
    g.practice ||
    g.phase !== 0 ||
    g.day < 2 ||
    g.day % 7 === 0 ||
    g.day % 7 === 6 ||
    g.hour !== 9 ||
    g.seconds !== 37.5 ||
    g.adBudget <= g.adSpent ||
    !g.ledger.some((r) => /^ads\d+$/.test(r.key) && r.paid < 0)
  )
    return;
  const reach = S.capacity(g, 2);
  if (
    reach <= 0 ||
    S.totals(g).balance <
      Math.min(g.adBudget - g.adSpent, Math.ceil(g.adBudget / 8))
  )
    return;
  const risk =
    Math.max(0.08, 0.27 - reach * 0.1) + (g.adBudget === 1600 ? 0.08 : 0);
  const seed = (g.sales.cycle ?? g.seed) ^ Math.imul(g.day, 0x73d);
  const draw = (Math.imul(seed ^ (seed >>> 16), 0x9e3779b1) >>> 0) / 4294967296;
  if (draw >= risk) return;
  g.incidents.adStatus = 1;
  g.incidents.adStart = g.elapsed;
  const marketing = S.team(g).find(
    (p) => S.dept(p) === 2 && !p.away && availability(g, p) > 0,
  );
  S.log(
    g,
    "Audience check · Visitor ads are reaching jobseekers instead of buyers. Paid conversion is at 25% of normal. Check the audience before scaling up.",
    marketing?.id ?? -1,
  );
}

function wasted(g: Career) {
  if (adEfficiency(g) === 1) return 0;
  return pounds(
    g.ledger.reduce((total, row) => {
      if (
        /^ads\d+$/.test(row.key) &&
        Number(row.key.slice(3)) >= g.incidents.adStart
      )
        return total - row.paid;
      return total;
    }, 0),
  );
}

const targeting: Scenario = {
  question(g) {
    const spent = wasted(g);
    if (spent <= 0 || g.adBudget <= 0) return;
    const remaining =
      Math.max(0, g.adBudget - g.adSpent) +
      Math.max(0, g.planning - g.day) * g.adBudget;
    if (remaining <= 0) return;
    return [
      2,
      "Our ads missed the buyers",
      "We spent " +
        S.money(spent) +
        " reaching jobseekers. Paid sign-ups and buyer leads are converting at 25% of normal. We can’t recover that spend. What should we do with the remaining " +
        S.money(remaining) +
        "?",
      [
        [
          "Retarget buyers · keep " +
            S.money(g.adBudget) +
            "/day · restore conversion",
          0,
          0,
        ],
        ["Pause ads · organic only until you restart", 0, 0],
      ],
    ];
  },
  resolve(g, n) {
    const spent = wasted(g);
    if (spent <= 0 || (n !== 0 && n !== 1)) return "";
    g.incidents.adStatus = n === 0 ? 2 : 3;
    if (n === 1) g.adBudget = 0;
    return (
      (n === 0
        ? "Buyer targeting restored for future ads at " +
          S.money(g.adBudget) +
          "/day."
        : "Ads paused. Set a new daily budget to restart with the buyer audience.") +
      " The original " +
      S.money(spent) +
      " stays in marketing costs."
    );
  },
};

export const commercialCases: Record<"sponsorExit" | "targeting", Scenario> = {
  sponsorExit,
  targeting,
};
