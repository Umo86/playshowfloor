// Run after building dist. These are real career saves, injected only in the
// isolated Playwright guest profile. No debug endpoints or unlocked upgrades.
import { chromium, type Page } from "playwright-core";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { openDatabase } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";
import * as S from "../src/sunset/simulation.ts";
import type { Career } from "../src/sunset/simulation.ts";
import type { IncidentKey } from "../src/sunset/incidents.ts";

// Exercise both outcomes in the browser from the same paused careers. Capture
// the first occurrence of each issue, including the losses that need a Pro deal.
function pendingDecisions() {
  const decisions = new Map<IncidentKey, Career>();
  for (let seed = 1; seed <= 20 && decisions.size < 10; seed++) {
    const g = S.freshCareer(true, seed);
    for (const id of [0, 2, 6, 12, 18]) assert.ok(S.hire(g, id));
    g.step = 5;
    S.launch(g);
    g.paused = true;
    assert.ok(S.expand(g));
    assert.ok(S.buy(g, 1, true));
    assert.ok(S.buy(g, 5, true));
    for (let n = 0; n < 180 && g.phase !== 4; n++) {
      if (g.call === "film") S.showtime(g);
      if (g.call) {
        if (g.call === "incident") {
          const id = g.incidents.active!;
          if (!decisions.has(id))
            decisions.set(id, S.parseCareer(JSON.stringify(g)));
        }
        assert.ok(S.resolve(g, g.call, 0));
      } else S.advance(g, 0, true, 5000);
    }
  }
  assert.deepEqual([...decisions.keys()].sort(), [
    "artwork",
    "breakout",
    "catering",
    "duplicate",
    "equipment",
    "hall",
    "handback",
    "rigging",
    "sponsorExit",
    "targeting",
  ]);
  return decisions;
}
const decisions = pendingDecisions();
mkdirSync("work", { recursive: true });
const key = "profile-guest-free-slot-31";
const dir = mkdtempSync(join(tmpdir(), "show-incidents-"));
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
  await page.evaluate(() => document.fonts.ready.then(() => {}));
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
        .map((el) => [
          el.className,
          el.scrollWidth,
          el.clientWidth,
          el.textContent,
        ]),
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
  assert.deepEqual(actual.incidents, expected.incidents);
  assert.deepEqual(actual.movements, expected.movements);
  assert.equal(actual.call, expected.call);
  assert.deepEqual(actual.ops, expected.ops);
}
async function decision(page: Page, g: Career, n: number, width: number) {
  await restore(page, g);
  const call = S.questions(g)[g.call];
  const expected = structuredClone(g);
  const q = page.locator(".meeting");
  assert.equal(await q.locator("h2").textContent(), call[1]);
  assert.equal(await page.locator(".dailyPop").count(), 0);
  await q.locator(".speaker .sfportrait").waitFor();
  const speaker = S.speaker(g);
  assert.equal(
    await q.locator(".speaker h3").textContent(),
    speaker?.name ?? "Julie Bennett",
  );

  assert.equal(await q.locator(".answer").count(), 2);
  if (
    ["equipment", "duplicate", "sponsorExit", "artwork"].includes(
      g.incidents.active!,
    )
  ) {
    await page.screenshot({
      path: "work/incident-" + width + "-" + g.incidents.active + ".png",
      animations: "disabled",
    });
  }
  const answer = q.locator(".answer").nth(n);
  const effect = S.impact(g, n);
  const preview = await answer.locator(".impact").innerText();
  assert.ok(
    preview.includes(effect.profit ? S.money(effect.profit) : "No change"),
    preview,
  );
  if (effect.cash) assert.ok(preview.includes(S.money(effect.cash)), preview);

  assert.ok(S.resolve(expected, g.call, n));
  S.stampChanges(expected, "CEO decision");
  await answer.click();
  await page.locator(".atTable").waitFor();
  await compare(page, expected);
  await confirmSave(page, expected);
  await page.reload();
  await page.locator(".atTable").waitFor();
  await compare(page, expected);
  await confirmSave(page, expected);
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
    for (const [label, g] of decisions) {
      try {
        for (const choice of [0, 1]) {
          await decision(page, g, choice, width);
          console.log(width, label, choice, "passed");
        }
      } catch (err) {
        console.error(
          width,
          label,
          errors,
          (await page.locator("body").innerText()).slice(0, 850),
        );
        throw err;
      }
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
