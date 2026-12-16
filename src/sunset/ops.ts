import * as S from "./simulation.ts";
import { availability, saving } from "./peopleEvents.ts";
import type { Career, Call, Person } from "./simulation.ts";

// Scope and agreed cost are separate: changing tier is not a negotiation saving.
export const baseline = 75000;
const standard = [1, 1, 1, 1, 1, 1];
const risk = [0.18, 0.08, 0.03];
const pounds = (v: number) => Math.round(v * 100) / 100;
const sum = (a: number[]) => pounds(a.reduce((v, n) => v + n, 0));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const validPicks = (a: number[]) =>
  Array.isArray(a) && a.length === 6 && a.every((q) => [0, 1, 2].includes(q));

type Offer = { original: number; price: number; owner: number };
type Order = {
  service: number;
  tier: number;
  supplier: string;
  invoice: string;
  scope: number;
  price: number;
  owner: number;
  deadline: number;
  checked: boolean;
};
type Kind =
  | "extra"
  | "invoice"
  | "signs"
  | "freight"
  | "cover"
  | "booking"
  | "balance"
  | "deposit"
  | "included"
  | "prevented";
export type Extra = {
  id: string;
  root: string;
  title: string;
  supplier: number;
  lines: number[];
  mandatory?: boolean;
  reducedService?: boolean;
  atRisk?: boolean;
  qualityRisk?: number;
};
type Incident = Extra & {
  kind: Kind;
  phase: number;
  owner: number;
  trigger: number;
  deadline: number;
  risk: number;
  outcome: string;
  charge: number;
  prevented: number;
  picks?: number[];
  scheduled?: boolean;
  // A message records the cause even if a worker subsequently leaves.
  reason: string;
};
export function freshOps(seed: number) {
  return {
    seed: (seed ^ 0xc17a7e5) >>> 0,
    lead: -1,
    reserve: 5000,
    used: 0,
    coveredUntil: 0,
    openingSold: 0,
    offers: [] as Offer[][],
    orders: [] as Order[],
    cases: [] as Incident[],
    extras: [] as string[],
    credits: [] as { id: string; invoice: string; amount: number }[],
    reconciled: false,
  };
}
export type OpsState = ReturnType<typeof freshOps>;

// A supplier's draw is keyed by milestone, so checking another order cannot reroll it.
function draw(g: Career, key: string) {
  let x = g.ops.seed;
  for (let i = 0; i < key.length; i++)
    x = Math.imul(x ^ key.charCodeAt(i), 16777619);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function supplier(i: number, tier: number) {
  return String(S.packages[i][2 + tier]);
}
function order(i: number, tier: number, owner: number, price: number): Order {
  return {
    service: i,
    tier,
    supplier: supplier(i, tier),
    invoice: "bid" + i,
    scope: S.quote(i, tier),
    price,
    owner,
    deadline: 24 * Math.floor(i / 2) + 2,
    checked: false,
  };
}
export function migrateOps(g: Career) {
  if (!g.ops) {
    g.ops = freshOps(g.seed);
    g.ops.openingSold = S.sold(g).length;
    if (validPicks(g.booked)) {
      g.ops.orders = g.booked.map((q, i) => {
        const cost = g.ledger.find((r) => r.key === "bid" + i)?.value;
        const o = order(i, q, -1, cost === undefined ? S.quote(i, q) : -cost);
        // Older careers have already resolved all build risks at phase entry.
        o.checked = g.phase > 0;
        return o;
      });
    }
    g.ops.reconciled = g.phase >= 3;
  }
  const a = g.ops;
  if (
    !Number.isInteger(a.seed) ||
    !Number.isInteger(a.lead) ||
    !Number.isFinite(a.reserve) ||
    a.reserve < 0 ||
    a.reserve > 5000 ||
    !Number.isFinite(a.used) ||
    a.used < 0 ||
    a.used > a.reserve ||
    !Array.isArray(a.offers) ||
    ![0, 6].includes(a.offers.length) ||
    a.offers.some(
      (b, i) =>
        !Array.isArray(b) ||
        b.length !== 3 ||
        b.some(
          (q, j) =>
            q.original !== S.quote(i, j) ||
            !Number.isFinite(q.price) ||
            q.price < q.original * 0.95 ||
            q.price > q.original,
        ),
    ) ||
    !Array.isArray(a.orders) ||
    a.orders.length !== g.booked.length ||
    a.orders.some(
      (o, i) =>
        o.service !== i || o.tier !== g.booked[i] || o.invoice !== "bid" + i,
    ) ||
    !Array.isArray(a.cases) ||
    new Set(a.cases.map((c) => c.id)).size !== a.cases.length ||
    a.cases.some(
      (c) =>
        !validExtra(c) ||
        (c.scheduled !== undefined &&
          (typeof c.scheduled !== "boolean" ||
            !["booking", "balance"].includes(c.kind))) ||
        typeof c.outcome !== "string" ||
        !Number.isFinite(c.charge) ||
        c.charge < 0 ||
        (c.kind === "deposit" && (!c.picks || !validPicks(c.picks))),
    ) ||
    !Array.isArray(a.credits) ||
    !Array.isArray(a.extras) ||
    new Set(a.extras).size !== a.extras.length ||
    (g.call === "ops" && !pending(g))
  )
    throw Error("Invalid Operations records");
}

export function opsSummary(g: Career) {
  const a = g.ops;
  const savings = sum(a.orders.map((o) => o.scope - o.price));
  const credits = sum(a.credits.map((c) => c.amount));
  const extras = sum(
    a.extras.map(
      (key) =>
        -(g.ledger.find((r) => r.key === key)?.value ?? 0) +
        sum(a.credits.filter((c) => c.invoice === key).map((c) => c.amount)),
    ),
  );
  const prevented = sum(a.cases.map((c) => c.prevented));
  const scope = a.orders.length
    ? sum(a.orders.map((o) => o.scope)) - baseline
    : 0;
  return {
    savings,
    extras,
    credits,
    prevented,
    scope,
    variance: pounds(scope + extras - savings - credits),
    remaining: pounds(a.reserve - a.used),
  };
}
// Cross-department incidents can attribute an existing cost without a second posting.
export function recordOpsExpense(g: Career, key: string) {
  if (
    !g.ops.extras.includes(key) &&
    g.ledger.some((r) => r.key === key && r.value < 0)
  )
    g.ops.extras.push(key);
}
function ability(p: Person) {
  const [skill, , reliability, teamwork, resilience] = p.profile;
  return (
    (0.4 * skill + 0.35 * reliability + 0.15 * teamwork + 0.1 * resilience) / 20
  );
}
export function opsPerformance(g: Career, tier = 1) {
  const candidates = S.team(g).filter(
    (p) => S.dept(p) === 1 && availability(g, p) > 0,
  );
  const score = (p: Person) =>
    p.away ? 0.85 : ability(p) * availability(g, p);
  candidates.sort((a, b) => score(b) - score(a) || a.id - b.id);
  const lead = candidates[0];
  const cover = g.ops.coveredUntil > g.elapsed;
  const qualifiedHours =
    8 * (candidates.length ? 1 + 0.7 * (candidates.length - 1) : cover ? 1 : 0);
  const changes = g.ops.cases.filter((c) => !c.outcome).length;
  const requiredHours =
    8 +
    Math.max(0, g.size - 1) * 2 +
    Math.max(0, S.sold(g).length - g.ops.openingSold) * 0.12 +
    changes;
  const execution = lead ? clamp(score(lead), 0.45, 1.55) : cover ? 0.85 : 0;
  const load = qualifiedHours
    ? clamp(requiredHours / qualifiedHours, 0.75, 1.75)
    : 1.75;
  return {
    owner: lead && !lead.away ? lead.id : -1,
    execution,
    load,
    qualifiedHours,
    requiredHours,
    delayRisk: execution
      ? clamp((risk[tier] * load) / execution, 0.01, 0.65)
      : 0,
  };
}
function report(g: Career, c: Incident, message: string) {
  c.outcome = message;
  S.log(
    g,
    (g.staff[c.owner]?.name ?? "Julie Bennett") + " · " + message,
    c.owner,
  );
}
function negotiate(g: Career) {
  if (g.ops.offers.length || g.booked.length) return;
  const { owner, execution, load } = opsPerformance(g);
  g.ops.lead = owner;
  g.ops.openingSold = S.sold(g).length;
  g.ops.offers = S.packages.map((_, i) =>
    [0, 1, 2].map((tier) => {
      const original = S.quote(i, tier);
      const win =
        owner >= 0 &&
        draw(g, "offer-" + i + "-" + tier) <
          clamp((0.49 * execution) / load, 0.08, 0.94);
      const percent = win
        ? clamp(
            Math.round(
              (3 * execution) / load +
                draw(g, "rate-" + i + "-" + tier) * 2 -
                1,
            ),
            1,
            5,
          )
        : 0;
      return { owner, original, price: pounds(original * (1 - percent / 100)) };
    }),
  );
  const proposed = baseline - opsAllowance(g);
  S.log(
    g,
    (g.staff[owner]?.name ?? "Julie Bennett") +
      " · " +
      (proposed > 0
        ? "Same specification. Suppliers offered " +
          S.money(proposed) +
          " off the standard package."
        : "Standard supplier quotes checked. No price change."),
    owner,
  );
}
export function opsPrice(g: Career, i: number, tier: number): number {
  const signed = g.ops.orders[i];
  return signed?.tier === tier
    ? signed.price
    : (g.ops.offers[i]?.[tier]?.price ?? S.quote(i, tier));
}
export function opsAllowance(g: Career): number {
  return g.booked.length ? 0 : sum(standard.map((q, i) => opsPrice(g, i, q)));
}
function sign(g: Career, picks: number[], deferred = false, due = "close") {
  if (
    g.booked.length ||
    picks.some((_, i) => g.ledger.some((r) => r.key === "bid" + i))
  )
    return false;
  const a = g.ops;
  a.orders = picks.map((tier, i) =>
    order(i, tier, a.offers[i]?.[tier]?.owner ?? -1, opsPrice(g, i, tier)),
  );
  g.booked = picks.slice();
  let paid = 0;
  for (const o of a.orders) {
    const deposit = deferred ? 0 : pounds(o.price * 0.3);
    S.post(
      g,
      o.invoice,
      o.supplier + " · " + S.packages[o.service][0],
      -o.price,
      deposit ? -deposit : 0,
    );
    paid += deposit;
    if (o.owner >= 0 && o.scope > o.price)
      saving(g, o.owner, pounds(o.scope - o.price));
  }
  g.quality += picks.reduce((n, x) => n + x - 1, 0);
  S.log(
    g,
    (g.staff[a.lead]?.name ?? "Julie Bennett") +
      " · All six services booked. " +
      (deferred
        ? "Deposit deferred to " + due + "."
        : S.money(paid) + " deposits paid.") +
      " Negotiated savings " +
      S.money(opsSummary(g).savings) +
      ".",
    a.lead,
  );
  return true;
}
function cashAvailable(g: Career) {
  const t = S.totals(g);
  const outstanding = sum(
    g.ledger.filter((r) => r.value < r.paid).map((r) => r.paid - r.value),
  );
  return pounds(t.balance - outstanding);
}
export function contractOps(g: Career, picks: number[]) {
  if (
    g.phase !== 0 ||
    g.booked.length ||
    !validPicks(picks) ||
    g.ops.cases.some(
      (c) => (c.kind === "deposit" || c.kind === "booking") && !c.outcome,
    )
  )
    return false;
  const amount = sum(picks.map((tier, i) => opsPrice(g, i, tier)));
  if (amount > cashAvailable(g)) {
    const c = register(
      g,
      {
        id: "terms",
        root: "terms",
        supplier: 0,
        title: "Supplier commitments exceed available cash",
        lines: [amount],
      },
      "deposit",
    );
    c.picks = picks.slice();
    c.reason =
      "Six scopes total " +
      S.money(amount) +
      ". Existing bills leave " +
      S.money(cashAvailable(g)) +
      " free.";
    return false;
  }
  return sign(g, picks);
}
export function finaliseOps(g: Career) {
  if (g.booked.length) return;
  const review = g.ops.cases.find((c) => c.kind === "deposit" && !c.outcome);
  if (review)
    report(g, review, "Essential services retained on deferred terms.");
  sign(g, standard, opsAllowance(g) > cashAvailable(g));
}

function validExtra(e: Extra) {
  return (
    !!e &&
    typeof e.id === "string" &&
    !!e.id &&
    typeof e.root === "string" &&
    !!e.root &&
    typeof e.title === "string" &&
    Number.isInteger(e.supplier) &&
    e.supplier >= 0 &&
    e.supplier < 6 &&
    Array.isArray(e.lines) &&
    e.lines.length > 0 &&
    e.lines.every((n) => Number.isFinite(n) && n >= 0)
  );
}
function register(g: Career, e: Extra, kind: Kind): Incident {
  const state = opsPerformance(g, g.booked[e.supplier] ?? 1);
  const c: Incident = {
    ...e,
    lines: e.lines.slice(),
    kind,
    phase: g.phase,
    owner: state.owner,
    trigger: g.elapsed,
    deadline: g.elapsed + 2,
    risk: state.delayRisk,
    outcome: "",
    charge: 0,
    prevented: 0,
    reason: "",
  };
  g.ops.cases.push(c);
  return c;
}
function expense(
  g: Career,
  c: Incident,
  amount: number,
  deferred = false,
  label = c.title,
) {
  const key = "ops-extra-" + c.id;
  if (amount > 0 && S.post(g, key, label, -amount, deferred ? 0 : -amount)) {
    c.charge = amount;
    recordOpsExpense(g, key);
  }
}
// Credits amend the particular payable. For a paid invoice, settle only the refund.
export function creditOps(
  g: Career,
  id: string,
  invoice: string,
  amount: number,
) {
  const row = g.ledger.find((r) => r.key === invoice);
  if (
    !row ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > -row.value ||
    (!g.ops.extras.includes(invoice) &&
      !g.ops.orders.some((o) => o.invoice === invoice)) ||
    g.ops.credits.some((c) => c.id === id)
  )
    return false;
  const credit = pounds(amount);
  row.value = pounds(row.value + credit);
  if (row.paid < row.value)
    S.settle(g, row, row.value, "Supplier refund · " + row.label);
  g.ops.credits.push({ id, invoice, amount: credit });
  return true;
}
function authorise(g: Career, c: Incident) {
  const amount = sum(c.lines);
  const related = sum(
    g.ops.cases
      .filter((r) => r !== c && r.root === c.root)
      .map((r) => (r.outcome ? r.charge : sum(r.lines))),
  );
  const forecast = S.totals(g).forecast;
  const free = cashAvailable(g);
  c.reason =
    amount + related > 750
      ? "Related extras exceed £750."
      : amount > g.ops.reserve - g.ops.used
        ? "The contingency is too low."
        : c.reducedService || c.atRisk || (c.qualityRisk ?? 0) >= 5
          ? "Opening or service is at risk."
          : amount > free
            ? "Other bills need this cash."
            : (forecast >= 0 && amount > forecast) ||
                (forecast < 0 && amount >= 500)
              ? "The margin is at risk."
              : "";
  if (c.mandatory) {
    expense(g, c, amount, true);
    c.kind = "invoice";
    if (c.reason) return;
  } else {
    if (c.reason) return;
    expense(g, c, amount);
  }
  g.ops.used = pounds(g.ops.used + amount);
  if (c.kind === "cover") g.ops.coveredUntil = g.elapsed + 24;
  report(
    g,
    c,
    c.title +
      " · " +
      S.money(amount) +
      (c.mandatory ? " payable at close." : " paid."),
  );
}
export function raiseExtra(g: Career, e: Extra) {
  if (g.phase >= 4 || !validExtra(e) || g.ops.cases.some((c) => c.id === e.id))
    return false;
  const c = register(g, e, "extra");
  authorise(g, c);
  return true;
}
function pending(g: Career) {
  return g.ops.cases.find((c) => !c.outcome);
}
export function openOps(g: Career) {
  if (g.call || g.phase === 4 || g.step !== 6) return false;
  const c = pending(g);
  if (!c) return false;
  g.who = c.owner;
  g.call = "ops";
  return true;
}

const entry = standard.map(() => 0);
const depositTotal = (g: Career, picks: number[]) =>
  sum(picks.map((tier, i) => pounds(opsPrice(g, i, tier) * 0.3)));
function outstanding(g: Career, index: number) {
  const o = g.ops.orders[index];
  if (!o) return;
  return g.ledger.find((r) => r.key === o.invoice && r.value < r.paid);
}
function collect(g: Career, index: number, deposit: boolean) {
  const invoice = outstanding(g, index);
  if (!invoice) return 0;
  const o = g.ops.orders[index];
  // A credit can shrink a balance but can never turn a collection into another deposit.
  const target = deposit
    ? Math.max(invoice.value, -pounds(o.price * 0.3))
    : invoice.value;
  const amount = pounds(invoice.paid - target);
  if (amount <= 0) return 0;
  S.settle(
    g,
    invoice,
    target,
    o.supplier + " · " + (deposit ? "30% deposit" : "contract balance"),
  );
  return amount;
}
function settleScheduled(g: Career) {
  for (const c of g.ops.cases) {
    if (!c.scheduled || !c.outcome) continue;
    const deposit = c.kind === "booking";
    const phase = deposit ? 1 : 2;
    if (
      g.phase < phase ||
      (g.phase === phase && g.day === 1 && g.hour < (deposit ? 10 : 11))
    )
      continue;
    const amount = deposit
      ? sum(g.ops.orders.map((o) => collect(g, o.service, true)))
      : collect(g, 0, false);
    c.scheduled = false;
    if (amount > 0)
      S.log(
        g,
        (deposit
          ? "Six deferred deposits"
          : g.ops.orders[0].supplier + " · deferred balance") +
          " paid as agreed · " +
          S.money(amount) +
          ". Already in costs.",
        c.owner,
      );
  }
}
function requestPayments(g: Career) {
  if (
    g.phase === 0 &&
    !g.booked.length &&
    g.ops.offers.length &&
    (g.day > 1 || g.hour >= 14) &&
    !g.ops.cases.some((c) => c.kind === "booking")
  ) {
    register(
      g,
      {
        id: "booking",
        root: "terms",
        supplier: 0,
        title: "Six supplier deposits",
        lines: standard.map((tier, i) => pounds(opsPrice(g, i, tier) * 0.3)),
      },
      "booking",
    );
  }
  if (
    g.phase === 1 &&
    g.day === 3 &&
    g.hour >= 13 &&
    !g.ops.cases.some((c) => c.kind === "balance")
  ) {
    // Manual arrangements to pay everything at close remain binding.
    if (
      g.ops.cases.some((c) => c.kind === "deposit") &&
      g.ops.orders.length &&
      g.ledger.find((r) => r.key === g.ops.orders[0].invoice)?.paid === 0
    )
      return;
    const r = outstanding(g, 0);
    if (r)
      register(
        g,
        {
          id: "contract-balance",
          root: "terms",
          supplier: 0,
          title: "General contractor balance",
          lines: [pounds(r.paid - r.value)],
        },
        "balance",
      );
  }
}
export function rejectIndex(g: Career): number {
  const c = pending(g);
  if (g.call !== "ops" || !c) return -1;
  if (c.kind === "booking" || c.kind === "balance") return 1;
  if (c.kind === "invoice" || c.kind === "deposit") return 0;
  return opsQuestion(g)[3].length - 1;
}
export function opsQuestion(g: Career): Call {
  const c = pending(g);
  if (!c) return [1, "", "", []];
  const cost = sum(c.lines);
  const value = S.money(cost);
  const name = g.ops.orders[c.supplier]?.supplier ?? S.packages[c.supplier][0];
  const desc = name + " · " + c.reason;
  switch (c.kind) {
    case "booking": {
      const total = opsAllowance(g);
      const unavailable = total > cashAvailable(g);
      return [
        1,
        c.title,
        "All six quotes total " +
          S.money(total) +
          ". The suppliers want " +
          value +
          " now (30%) to lock in the crew. " +
          (unavailable ? "Current cash won’t cover every commitment. " : "") +
          "The contractor’s balance is due on build day 3.",
        [
          ["Pay " + value + " now · relief crews", 0, 0],
          ["Defer " + value + " to build day 1, 10:00 · pay £375 fee", 0, 0],
          [
            "Single shifts · pay " +
              S.money(depositTotal(g, entry)) +
              " · higher delay risk",
            0,
            -6,
          ],
        ],
      ];
    }
    case "balance":
      return [
        1,
        c.title,
        name +
          " needs " +
          value +
          " to settle the build. This cost is already in the forecast. Only fees change the margin.",
        [
          ["Pay " + value + " now", 0, 0],
          ["Extend to opening day, 11:00 · pay £250 fee", 0, 0],
          [
            "Settle at close · " +
              S.money(pounds(cost * 0.04)) +
              " late charge (4%) · −2 quality",
            0,
            -2,
          ],
        ],
      ];
    case "deposit":
      return [
        1,
        "Supplier deposits",
        c.reason +
          " Julie recommends asking for deferred terms. Keeping the full crew protects the build.",
        [
          ["Defer deposits to close", 0, 0],
          ["Secure all shifts now · " + S.money(cost * 0.3) + " deposit", 0, 0],
        ],
      ];
    case "cover":
      return [
        1,
        "Operations needs cover",
        c.reason +
          " The next supplier check needs a coordinator. Julie recommends a day of agency help.",
        [
          ["Agency coordinator for one day", 180, 0],
          ["Julie supervises · less time for exhibitors", 0, -2],
        ],
      ];
    case "invoice":
      return [
        1,
        c.title,
        desc +
          " " +
          value +
          " is already owed. Julie recommends protecting cash and paying on the due date.",
        [
          ["Keep the balance due at close", 0, 0],
          ["Pay the outstanding invoice now", 0, 0],
        ],
      ];
    case "signs":
      return [
        1,
        c.title,
        desc +
          " The artwork for 28 signs arrived after printing. Julie recommends replacement panels if cash is tight.",
        [
          ["Reprint all 28 signs", cost, 0],
          ["Use replacement panels · visible joins", 650, -2],
          ["Ask the exhibitor to fund the change · renewal risk", 0, -4],
        ],
      ];
    case "freight":
      return [
        1,
        c.title,
        desc +
          " Our truck missed the slot. Julie recommends evening delivery to protect opening.",
        [
          ["Book evening freight", cost, 0],
          ["Resequence the build · less rehearsal time", 0, -3],
        ],
      ];
    default:
      return [
        1,
        c.title,
        desc +
          " This extra costs " +
          value +
          ". Julie recommends funding it to keep the full service.",
        [
          ["Approve the extra", cost, 0],
          ["Reassign the crew · protect essential cover", 0, -2],
        ],
      ];
  }
}
export function resolveOps(g: Career, n: number) {
  if (g.call !== "ops" || !Number.isInteger(n)) return false;
  const c = pending(g),
    option = opsQuestion(g)[3][n];
  if (!c || !option) return false;
  const [title, cost, quality] = option;
  if (c.kind === "booking") {
    if (!sign(g, n === 2 ? entry : standard, n === 1, "build day 1, 10:00"))
      return false;
    if (n === 1) {
      c.scheduled = true;
      expense(g, c, 375, false, "Deferred supplier deposits · arrangement fee");
    }
  } else if (c.kind === "balance") {
    if (!outstanding(g, 0)) return false;
    if (n === 0) collect(g, 0, false);
    else if (n === 1) {
      c.scheduled = true;
      expense(g, c, 250, false, g.ops.orders[0].supplier + " · extension fee");
    } else {
      expense(
        g,
        c,
        pounds(sum(c.lines) * 0.04),
        true,
        g.ops.orders[0].supplier + " · late charge",
      );
      g.quality += quality;
    }
  } else if (c.kind === "invoice") {
    const row = g.ledger.find((r) => r.key === "ops-extra-" + c.id);
    if (!row) return false;
    if (n === 1) S.settle(g, row, row.value, c.title);
  } else if (c.kind === "deposit") {
    if (!c.picks || !sign(g, c.picks, n === 0)) return false;
  } else {
    if (c.kind === "cover") g.ops.coveredUntil = g.elapsed + 24;
    // New spending is a real obligation even when only deferred terms are viable.
    if (cost) expense(g, c, cost, cost > S.totals(g).balance);
    if (quality < 0) {
      const worker = g.staff[c.owner];
      if (worker) S.adjust(worker, 4, 5);
      g.quality += quality;
    }
  }
  const deferred =
    cost > 0 &&
    g.ledger.some((r) => r.key === "ops-extra-" + c.id && r.paid === 0);
  report(
    g,
    c,
    title +
      (cost
        ? " · " + S.money(cost) + (deferred ? " due at close" : " paid")
        : "") +
      (quality ? " · quality " + quality : ""),
  );
  g.who = -1;
  g.call = "";
  if (!g.outcomes.includes("ops:" + c.id)) g.outcomes.push("ops:" + c.id);
  return true;
}

function staffed(g: Career) {
  const team = opsPerformance(g);
  g.ops.lead = team.owner;
  if (team.qualifiedHours > 0) return true;
  const id = "coordinator-" + Math.floor(g.elapsed / 24);
  if (!g.ops.cases.some((c) => c.id === id)) {
    const c = register(
      g,
      {
        id,
        root: id,
        supplier: 0,
        title: "Agency coordinator for one day",
        lines: [180],
      },
      "cover",
    );
    authorise(g, c);
  }
  return g.ops.coveredUntil > g.elapsed;
}

export function checkDelivery(g: Career, o: Order) {
  if (o.checked || g.phase !== 1 || !staffed(g)) return;
  const { delayRisk, load, execution } = opsPerformance(g, o.tier);
  const i = o.service,
    key = "delivery-" + i;
  o.checked = true;
  const issue = draw(g, key) < delayRisk;
  const amount = [1850, 2400, 1400, 1100, 680, 1650][i];
  const title = [
    "Missed delivery slot",
    "Late branding",
    "Relief security shift",
    "Additional event hosts",
    "Extra cleaning shift",
    "Emergency AV setup",
  ][i];
  const e = { id: key, root: key, title, supplier: i, lines: [amount] };
  if (!issue) {
    if (i === 1 && draw(g, key + "-artwork") < 0.35) {
      const c = register(
        g,
        { ...e, title: "Amended proofs for 28 signs", lines: [180] },
        "extra",
      );
      authorise(g, c);
    } else if (
      i === 5 &&
      draw(g, key + "-audit") < clamp((0.5 * execution) / load, 0.05, 0.92)
    ) {
      const c = register(
        g,
        { ...e, title: "Equipment manifest checked", lines: [0] },
        "prevented",
      );
      c.prevented = 900;
      report(
        g,
        c,
        o.supplier +
          " · Duplicate equipment removed before invoicing. £900 avoided.",
      );
    }
    return;
  }
  const c = register(g, e, i === 0 ? "freight" : i === 1 ? "signs" : "extra");
  // Overtime is included in premium terms. Standard relief covers staff shortages.
  if ((o.tier === 2 && i !== 1) || (o.tier === 1 && [2, 3, 4].includes(i))) {
    c.kind = "included";
    c.prevented = amount;
    report(
      g,
      c,
      o.supplier +
        " · " +
        title +
        " covered by existing terms. " +
        S.money(amount) +
        " avoided.",
    );
    return;
  }
  authorise(g, c);
}

function reconcile(g: Career) {
  if (g.ops.reconciled || !staffed(g)) return;
  g.ops.reconciled = true;
  const av = g.ops.orders[5];
  if (!av) return;
  const { execution, load } = opsPerformance(g, av.tier);
  // A serial-number check verifies the claim before a supplier credit is posted.
  const audit =
    draw(g, "returns-proof") < clamp((0.6 * execution) / load, 0.1, 0.96);
  if (draw(g, "returns") < 0.5) {
    const c = register(
      g,
      {
        id: "equipment",
        root: "equipment",
        supplier: 5,
        title: "AV return claim",
        lines: [900],
      },
      "extra",
    );
    if (audit) {
      c.prevented = 900;
      report(
        g,
        c,
        av.supplier +
          " · Return scan confirms the kit is back. £900 claim avoided.",
      );
    } else {
      c.mandatory = true;
      authorise(g, c);
    }
  } else if (audit && creditOps(g, "unused-hire", av.invoice, 450)) {
    const c = register(
      g,
      {
        id: "hire-credit",
        root: "hire-credit",
        supplier: 5,
        title: "Unused AV hire",
        lines: [0],
      },
      "prevented",
    );
    report(
      g,
      c,
      av.supplier +
        " · Collection note verified. £450 credit reduces our final invoice.",
    );
    if (c.owner >= 0) saving(g, c.owner, 450);
  }
}

export function opsTick(g: Career) {
  if (
    g.practice ||
    g.step !== 6 ||
    g.call ||
    g.phase === 4 ||
    g.hour < 9 ||
    g.hour >= 17
  )
    return;
  settleScheduled(g);
  if (pending(g)) return;
  if (g.phase === 0 && !g.booked.length) {
    if (
      !g.ops.offers.length &&
      (g.day > 1 || g.hour > 10 || (g.hour === 10 && g.seconds >= 75))
    ) {
      if (!staffed(g)) return;
      negotiate(g);
    }
  }
  requestPayments(g);
  if (pending(g)) return;
  if (g.phase === 1) {
    const elapsed = (g.day - 1) * 24 + g.hour - 9;
    for (const order of g.ops.orders) {
      if (!order.checked && order.deadline <= elapsed) checkDelivery(g, order);
      if (pending(g)) break;
    }
  }
  if (g.phase === 3 && g.hour >= 11) reconcile(g);
}
