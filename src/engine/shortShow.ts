import { type Game, report } from "./game.ts";
import { type Briefing, option } from "../data/briefings.ts";
import { partner, firm, nextBuyer } from "./business.ts";
import { types } from "../data/config.ts";
import { suppliers } from "../data/people.ts";

const cash = (v: number) => "£" + Math.round(v).toLocaleString("en-GB");

// Keep the original option order: the same contracts, deposits and invoices
// must settle identically if a player switches views in the middle of a call.
export function shortBrief(g: Game, b?: Briefing): Briefing | undefined {
  if (b) {
    const pair = b.choices.slice(0, 2);
    if (g.phase === "open")
      return {
        ...b,
        title: "Your sponsor needs a room",
        text:
          "The main stage is running late. How will you introduce " +
          partner(g) +
          " to buyers?",
        choices: [
          {
            ...pair[0],
            outcome: "Keep your promise and attract more visitors.",
          },
          {
            ...pair[1],
            label: "Give a floor tour",
            outcome: "Keep the fee but use your own team.",
          },
        ],
      };
    if (g.business.call === "withdrawal") {
      const stand = g.stands.find((s) => s.id === g.business.target)!;
      const replacement = nextBuyer(g, stand);
      return {
        ...b,
        text:
          firm(replacement, g.type) +
          " will take their " +
          stand.size +
          " m² at 15% off. Take the deal or try for full price?",
        choices: [
          {
            ...pair[0],
            label: "Take the deal",
            outcome: cash(replacement.value) + " in guaranteed sales.",
          },
          {
            ...pair[1],
            label: "Put it back on sale",
            outcome:
              "Refund the deposit and try to get " + cash(stand.value) + ".",
          },
        ],
      };
    }
    if (g.business.call === "sponsor")
      return {
        ...b,
        title: "A sponsor wants in",
        text:
          partner(g) +
          " will pay for a hosted session or a logo on every badge.",
        choices: [
          {
            ...pair[0],
            label: "Host a session",
            outcome: "You’ll need to make room on show day.",
          },
          {
            ...pair[1],
            label: "Sell the branding",
            outcome: "Get paid now with nothing else to organise.",
          },
        ],
      };
    if (g.business.call === "invoice")
      return {
        ...b,
        title:
          firm(
            g.stands.find((s) => s.id === g.business.invoice)!,
            g.type,
          ) + " hasn’t paid",
        text: "Their last payment is late. Wait three weeks or offer a discount to get paid now.",
        choices: [
          { ...pair[0], label: "Wait for full payment" },
          { ...pair[1], label: "Give a 5% discount" },
        ],
      };
    return b;
  }
  if (g.phase === "plan") return;
  const r = report(g);
  if (g.phase === "build") {
    const backup =
      g.rulings.find((a) => a.kind === "suppliers")?.picks?.[0] === 1;
    if (backup)
      return {
        title: "One crew to spare",
        department: 2,
        text:
          (g.rulings.find((a) => a.contract)?.contract?.lines[0]?.company ??
            "Your contractor") +
          " included a relief crew. Where should they spend the final shift?",
        choices: [
          {
            ...option("Help exhibitors set up", 0, 0, 2, 5),
            outcome: "Happier exhibitors are more likely to rebook.",
          },
          {
            ...option("Open a second entrance", 0, 5, 0, 0),
            outcome: "Shorter queues bring in more visitors.",
          },
        ],
      };
    const express = Math.ceil(750 + r.sqm * 0.9);
    const builder =
      g.rulings.find((r) => r.kind === "suppliers")?.contract?.lines[0]
        ?.company ?? suppliers.standBuilder;
    return {
      title: "The build is behind",
      department: 2,
      text:
        builder +
        " needs another shift to finish the stands. Hire a night crew or open a little later?",
      choices: [
        {
          ...option("Hire a night crew", -express, 0, 0, 2),
          outcome: "Open on time and keep every booking.",
        },
        {
          ...option("Open an hour later", 0, -6, 0, -3),
          outcome: "Save the fee but expect fewer visitors.",
        },
      ],
    };
  }
  if (g.phase === "open") {
    const stalls = Math.max(1, Math.round(r.visitors / 3000));
    return {
      title: "A café wants the foyer",
      department: 0,
      text:
        suppliers.catering +
        " wants the spare space for a café. You could also use it for free demonstrations.",
      choices: [
        {
          ...option("Rent out the foyer", stalls * 720, 0, 0, -1),
          outcome: "Get a fixed fee from the caterer.",
        },
        {
          ...option("Run demonstrations", -650, 6, 0, 3),
          outcome: types[g.type].public
            ? "Bring in more paying visitors."
            : "Bring more buyers to the stands.",
        },
      ],
    };
  }
  if (g.phase === "close" || g.phase === "post") {
    const withRenewals = report({ ...g, push: 2 }).rebook;
    const extras =
      Math.round(g.stands.length * withRenewals) -
      Math.round(g.stands.length * r.rebook);
    const fee = Math.max(500, Math.round(r.sqm * 0.7));
    if (extras <= 0)
      return {
        title: "One last sale",
        department: 2,
        text:
          suppliers.salvage +
          " will buy the leftover displays. The exhibitors would like them donated to a local college.",
        choices: [
          {
            ...option("Sell the displays", fee, 0, 0, 0),
            outcome: "Put the proceeds towards this show.",
          },
          {
            ...option("Donate them", 0, 0, 0, 4),
            outcome: "Build goodwill with exhibitors.",
          },
        ],
      };
    return {
      title: "Book them for next time?",
      department: 0,
      text: "The sales team can stay during pack-down to sign returning exhibitors before they leave.",
      choices: [
        {
          ...option("Stay for renewals", -fee, 0, 0, 0),
          outcome:
            "Get " +
            extras +
            " more " +
            (extras === 1 ? "booking" : "bookings") +
            " for next season.",
          renew: true,
        },
        {
          ...option("Finish on time", 0, 0, 0, 0),
          outcome: "Keep your profit and take the usual renewals.",
        },
      ],
    };
  }
}
