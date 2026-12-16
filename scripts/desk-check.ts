// Run after building dist. These are real career saves, injected only in the
// isolated Playwright guest profile. No debug endpoints or unlocked upgrades.
import { chromium, type Page } from "playwright-core";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { openDatabase } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";
import * as S from "../src/sunset/simulation.ts";
import * as Ops from "../src/sunset/ops.ts";
import * as Sales from "../src/sunset/sales.ts";
import { decline } from "../src/sunset/decisions.ts";
import type { Career } from "../src/sunset/simulation.ts";

function career(seed: number) {
  const g = S.freshCareer(false, seed);
  for (const id of [0, 2, 6, 12, 18]) assert.ok(S.hire(g, id));
  g.step = 5;
  S.launch(g);
  g.paused = true;
  return g;
}

// Roll actual working hours, accepting earlier decisions so both the buyer
// and the two people credited with the same sale exist in the history.
function until(seed: number, condition: (g: Career) => boolean) {
  const g = career(seed);
  for (let i = 0; i < 150 && g.phase === 0; i++) {
    if (condition(g)) return g;
    if (g.call) assert.ok(S.resolve(g, g.call, 0));
    else S.advance(g, 0, true, 1);
  }
  throw Error("Scenario no longer reached for seed " + seed);
}
function beforeBoundary(hour: number) {
  const g = until(1, (s) => s.hour === hour && !s.call);
  S.advance(g, 36, true);
  S.advance(g, 0.5, false);
  assert.equal(g.seconds, 146);
  assert.equal(g.call, "");
  return g;
}
const sale = beforeBoundary(10),
  evening = beforeBoundary(16);
const dispute = until(2, (g) => g.peopleState.current?.kind === "credit");
const request = until(27, (g) => g.peopleState.current?.kind === "strain");
const absence = until(6, (g) => g.peopleState.current?.kind === "absence");
const price = until(1, (g) => g.sales.offer?.discount === 0.1);
const supplier = until(1, (g) => g.booked.length === 6 && !g.call);
assert.ok(
  Ops.raiseExtra(supplier, {
    id: "rush-reprint",
    root: "artwork",
    title: "Rush printing",
    supplier: 1,
    lines: [2400],
  }),
);
assert.ok(Ops.openOps(supplier));
const key = "profile-guest-free-slot-31";
const dir = mkdtempSync(join(tmpdir(), "show-desk-"));
const db = openDatabase(dir);
const server = createApp({ db, secure: false }).listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const errors: string[] = [];

async function slot(page: Page, data?: string) {
  return page.evaluate(
    ({ key, data }) =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open("keyval-store");
        open.onupgradeneeded = () => open.result.createObjectStore("keyval");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(
            "keyval",
            data === undefined ? "readonly" : "readwrite",
          );
          const store = tx.objectStore("keyval");
          if (data !== undefined) store.put(data, key);
          const read = store.get(key);
          tx.oncomplete = () => {
            db.close();
            resolve(read.result);
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    { key, data },
  );
}

async function restore(page: Page, g: Career) {
  const saved = JSON.stringify(g);
  S.parseCareer(saved);
  await page.goto(base + "/api/access");
  assert.equal(await slot(page, saved), saved);
  await page.goto(base + "/play/");
  await page.locator(".sfbar").waitFor();
  await compare(page, g);
}
async function compare(page: Page, g: Career) {
  const t = S.totals(g);
  assert.deepEqual(await page.locator(".figure b").allTextContents(), [
    S.money(t.balance),
    S.money(t.forecast),
  ]);
  const scores = S.satisfaction(g);
  assert.deepEqual(await page.locator(".sfbar .ratings b").allTextContents(), [
    scores.staff + "%",
    scores.exhibitors + "%",
  ]);
  const spill = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  assert.ok(spill <= 1, "Screen overflows by " + spill + " pixels");
  const clipped = await page
    .locator(".sfscene, .question, .answer, .sfbar")
    .evaluateAll((nodes) =>
      nodes
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    );
  assert.deepEqual(clipped, [], "Game controls overflow their container");
}
async function confirmSave(page: Page, expected: Career) {
  const actual = S.parseCareer(await slot(page));
  assert.deepEqual(actual.ledger, expected.ledger);
  assert.deepEqual(S.totals(actual), S.totals(expected));
  assert.deepEqual(actual.staff, expected.staff);
  assert.deepEqual(actual.peopleState, expected.peopleState);
  assert.deepEqual(actual.reports, expected.reports);
  assert.deepEqual(actual.sales, expected.sales);
  assert.deepEqual(actual.timeline, expected.timeline);
  assert.deepEqual(actual.ops, expected.ops);
}
async function trade(page: Page, g: Career, daily = false) {
  await restore(page, g);
  const next = structuredClone(g);
  S.advance(next, 1, false);
  assert.equal(next.call, "");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  if (daily) {
    const r = next.reports[0];
    assert.ok(r);
    const text = await page.locator(".dailyPop .report3").innerText();
    for (const expected of [
      S.money(r.receipts!),
      S.money(r.payments!),
      S.money(r.closingCash!),
      S.money(r.forecast),
      r.watch,
    ])
      assert.ok(text.includes(expected), expected);
    await page.locator(".dailyPop button").click();
  } else {
    assert.ok(next.sales.deals.length > g.sales.deals.length);
    const deal = next.sales.deals.at(-1)!;
    const row = page
      .locator(".atTable .update")
      .filter({ hasText: deal.firm })
      .first();
    await row.locator(".sfportrait").waitFor();
    const text = await row.innerText();
    assert.ok(text.includes(next.staff[deal.closer].name));
    assert.ok(text.includes(S.money(deal.amount)));
  }
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await compare(page, next);
  await confirmSave(page, next);
  if (daily) {
    await page.reload();
    await page.locator(".liveBudget").click();
    const day = page.locator("dialog .report3, [role=dialog] .report3").last();
    assert.ok((await day.innerText()).includes(next.reports[0].watch));
  }
}
async function decision(page: Page, g: Career, n: number) {
  await restore(page, g);
  const call = S.questions(g)[g.call];
  const expected = structuredClone(g);
  const q = page.locator(".meeting");
  assert.equal(await q.locator("h2").textContent(), call[1]);
  assert.equal(await page.locator(".dailyPop").count(), 0);
  await q.locator(".speaker .sfportrait").waitFor();
  const speaker = S.speaker(g)!;
  assert.equal(await q.locator(".speaker h3").textContent(), speaker.name);
  if (g === dispute) {
    await q.locator(".otherVoice .sfportrait").waitFor();
    const c = g.peopleState.current!;
    assert.ok(
      g.sales.deals.some(
        (d) =>
          d.origin === c.worker && d.closer === c.other && d.stand === c.stand,
      ),
    );
    assert.ok(
      (await q.locator(".otherVoice").innerText()).includes(
        g.staff[c.other].name,
      ),
    );
  }
  const answer = q.locator(".answer").nth(n);
  const effect = S.impact(g, n);
  const preview = await answer.locator(".impact").innerText();
  assert.ok(
    preview.includes(effect.profit ? S.money(effect.profit) : "No change"),
    preview,
  );
  if (effect.cash) assert.ok(preview.includes(S.money(effect.cash)), preview);
  if (g === supplier) assert.equal(effect.cash, -2400);
  if (g === dispute) {
    assert.equal(effect.cash, 0);
    assert.ok(
      Math.abs(effect.profit) < 2 * 8400,
      "One-hour mediation removed sales for the entire edition",
    );
  }
  if (g === price) {
    assert.equal(effect.profit, -840);
    assert.equal(effect.cash, 1748);
  }
  if (g === request) assert.equal(effect.cash, -850);
  assert.ok(S.resolve(expected, g.call, n));
  if (g === absence) {
    assert.ok(expected.staff[speaker.id].cover);
    assert.ok(expected.staff[speaker.id].away);
  }
  S.stampChanges(expected, "CEO decision");
  await answer.click();
  await page.locator(".atTable").waitFor();
  await compare(page, expected);
  await confirmSave(page, expected);
}
async function approveOutreach(page: Page) {
  const g = career(123);
  g.day = 2;
  g.elapsed = 24;
  await restore(page, g);
  assert.ok(Sales.retarget(g, true));
  await page
    .locator(".quiet")
    .getByRole("button", { name: /Approve/ })
    .click();
  await page.locator(".quiet").waitFor({ state: "hidden" });
  await compare(page, g);
  await confirmSave(page, g);
}
async function refuse(page: Page, deposit: boolean) {
  const g = career(123);
  if (deposit) {
    g.hour = 14;
    g.elapsed = 5;
    Ops.opsTick(g);
    Ops.openOps(g);
    assert.equal(g.call, "ops");
  } else {
    S.nextTopic(g);
    assert.equal(g.call, "breakfast");
  }
  await restore(page, g);
  const button = page.locator(".answer.reject");
  if (deposit) assert.match(await button.innerText(), /375/);
  assert.ok(decline(g));
  await button.click();
  await page.locator(".atTable").waitFor();
  await compare(page, g);
  await confirmSave(page, g);
  if (deposit) {
    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("button", { name: "Suppliers", exact: true }).click();
    await page.getByText("Supplier payment schedule").waitFor();
    const bills = page.locator(".bill");
    assert.equal(await bills.count(), 7);
    for (const order of g.ops.orders)
      assert.equal(await bills.filter({ hasText: order.supplier }).count(), 1);
    const lease = g.ledger.find((r) => r.key === "lease")!;
    const venue = bills.filter({ hasText: lease.label });
    assert.equal(await venue.count(), 1);
    assert.ok(
      (await venue.innerText()).includes(S.money(lease.paid - lease.value)),
    );
  }
}
let browser;
try {
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  for (const width of [1366, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 820 },
    });
    page.setDefaultTimeout(8000);
    page.on("pageerror", (err) => errors.push(err.message));
    for (const [label, run] of [
      ["automatic sale", () => trade(page, sale)],
      ["marketing recovery", () => approveOutreach(page)],
      ["reject employee proposal", () => refuse(page, false)],
      ["defer supplier deposits", () => refuse(page, true)],
      ["shared lead", () => decision(page, dispute, 2)],
      ["team relief", () => decision(page, request, 0)],
      ["sickness cover", () => decision(page, absence, 0)],
      ["discount", () => decision(page, price, 0)],
      ["supplier extra", () => decision(page, supplier, 0)],
      ["daily close and reload", () => trade(page, evening, true)],
    ] as const) {
      try {
        await run();
      } catch (err) {
        console.error(
          width,
          label,
          errors,
          (await page.locator("body").innerText()).slice(0, 850),
        );
        throw err;
      }
      console.log(width, label, "passed");
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
