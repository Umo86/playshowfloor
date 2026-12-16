import * as S from "./simulation";
import * as P from "./peopleEvents";
import * as Ops from "./ops";

import type { Career } from "./simulation";

const proposals = [
  "breakfast",
  "stage",
  "press",
  "balcony",
  "upgrade",
  "training",
  "renew",
  "follow",
];
// A refusal of cover, a sale or a supplier quote still needs the appropriate
// settlement. Reuse that outcome so no hold, repayment or incident is lost.
export function refusal(g: Career) {
  if (g.practice || !g.call || g.phase === 4) return;
  const c = g.peopleState.current;
  if (g.call === "person" && c) {
    switch (c.kind) {
      case "raise":
        return { index: -1, label: "Reject pay request" };
      case "review":
        return { index: 2, label: "Reject raise" };
      case "mentoring":
        return { index: 1, label: "Reject coaching" };
      case "absence":
        return { index: 1, label: "Reject agency cover" };
      case "strain":
        return { index: 2, label: "Reject support" };
      case "promise":
        return { index: 2, label: "Reject free power" };
      case "credit":
        return { index: -1, label: "Reject both claims" };
      case "retention":
        return { index: 2, label: "Reject retention request" };
    }
  }
  if (g.call === "salesOffer")
    return {
      index: S.questions(g)[g.call][3].length - 1,
      label: "Reject offer",
    };
  if (g.call === "ops") {
    const index = Ops.rejectIndex(g);
    if (index >= 0)
      return {
        index,
        label:
          g.ops.cases.find((c) => !c.outcome)?.kind === "cover"
            ? "Reject agency cover"
            : "Reject request",
      };
  }
  if (proposals.includes(g.call))
    return { index: -1, label: "Reject proposal" };
}
export function decline(g: Career) {
  const r = refusal(g);
  if (!r) return false;
  const c = g.peopleState.current;
  const id = g.call === "person" && c ? c.worker : (S.speaker(g)?.id ?? -1);
  const p = g.staff[id],
    key = g.call;
  const reason = S.questions(g)[key][1];
  const before = p?.levels[1];
  if (r.index >= 0) {
    if (!S.resolve(g, key, r.index)) return false;
  } else {
    if (key === "person" && c) {
      if (c.kind === "credit") S.adjust(g.staff[c.other], 1, -5);
      g.peopleState.current = null;
      g.outcomes.push("person-" + c.id);
    } else g.outcomes.push(key);
    g.caseCount++;
    g.call = "";
    g.who = -1;
  }
  const loss = key === "person" && c?.kind === "review" ? 3 : 6;
  if (p) {
    // Never restore morale or charge a second decline penalty after a broken promise.
    p.levels[1] = Math.min(p.levels[1], Math.max(0, before - loss));
    p.trust = Math.max(0, p.trust - 3);
  }
  for (const q of S.team(g)) if (q.id !== id && !q.away) S.adjust(q, 1, -2);
  S.log(
    g,
    "CEO rejected “" +
      reason +
      "”. " +
      (p ? p.name + " morale " + (p.levels[1] - before) + " · " : "") +
      "colleagues on duty −2.",
    id,
  );
  return true;
}
export function refuseTip(g: Career, id: number) {
  const tip = P.checkIn(g);
  if (!tip || tip.p.id !== id) return false;
  P.snooze(g, id);
  const worker = g.staff[id];
  S.adjust(worker, 1, -4);
  for (const p of S.team(g)) if (p.id !== id && !p.away) S.adjust(p, 1, -1);
  g.caseCount++;
  S.log(
    g,
    worker.name + " · Support declined. Morale −4, colleagues on duty −1.",
    id,
  );
  return true;
}
