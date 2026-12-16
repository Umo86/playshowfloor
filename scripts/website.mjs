import { chromium } from "playwright-core";
import sharp from "sharp";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { openDatabase } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";
import { activate } from "../server/academy.mjs";
mkdirSync("work", { recursive: true });
const dir = mkdtempSync(join(tmpdir(), "show-site-"));
const db = openDatabase(dir);
const server = createApp({ db, secure: false, billing: { env: {} } }).listen(
  0,
  "127.0.0.1",
);
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const errors = [];
const password = randomBytes(20).toString("hex");
let browser;
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const link = (p, name) =>
  p.getByRole("link", { name, exact: true }).first().click();
const shot = async (p, name) => {
  const width = p.viewportSize().width;
  await p.evaluate(() => document.fonts.ready);
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    name + " overflows on " + width,
  );
  await p.screenshot({ path: "work/" + name + width + ".png", fullPage: true });
};
async function register(width, email, name) {
  const p = await browser.newPage({
    viewport: { width, height: width === 375 ? 812 : 820 },
    hasTouch: width === 375,
  });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  await p.goto(base);
  await p.locator(".sunHero").waitFor();
  for (const dept of ["Sales", "Operations", "Marketing", "Content"]) {
    await button(p, dept);
    assert.ok(
      (await p
        .locator("#cast .sfportrait>span")
        .filter({ hasText: dept })
        .count()) >= 6,
    );
  }
  await p.waitForTimeout(900);
  await shot(p, "website");
  await link(p, "Passes");
  await p.locator(".passShop h1").waitFor();
  await p.getByText("Checkout unavailable", { exact: true }).first().waitFor();
  assert.equal(await p.locator(".passGrid article").count(), 4);
  assert.match(await p.locator(".passPro").innerText(), /£14.99/);
  assert.match(await p.locator(".passStudio").innerText(), /£6.99/);
  assert.match(await p.locator(".certPitch").innerText(), /LinkedIn/);
  await shot(p, "passes");
  await link(p, "Team licences");
  await p.getByRole("link", { name: "Sign in to enquire" }).waitFor();
  await shot(p, "academy");
  await p.goto(base);
  await p.locator(".sunHero").waitFor();
  await link(p, "Register");
  await p.getByLabel("Display name").waitFor();
  await shot(p, "register");
  await p.getByLabel("Display name").fill(name);
  await p.getByLabel("Email address").fill(email);
  await p.getByLabel("Password").fill(password);
  await button(p, "Register");
  await p.getByText("My submissions", { exact: true }).waitFor();
  return p;
}
try {
  browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const p = await register(1366, "casey@example.invalid", "Casey Lane");
  await p
    .locator("main")
    .getByRole("link", { name: /Submit a character/ })
    .click();
  await button(p, "A colleague");
  await p.getByLabel("Character name").fill("Alex Walker");
  await p.getByRole("textbox", { name: "Job title" }).fill("Stage manager");
  await p.getByRole("combobox", { name: "Department" }).selectOption("2");
  await p
    .getByRole("textbox", { name: "Skills" })
    .fill("Logistics, scheduling, lighting");
  await button(p, "Portrait 4");
  const buffer = await sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="#62bcd0"/><circle cx="120" cy="120" r="84" fill="#ffd05a"/><path stroke="#12131f" stroke-width="12" d="M88 85v25m64-25v25m-70 30q38 60 76 0" fill="none"/></svg>',
    ),
  )
    .png()
    .toBuffer();
  await p
    .locator("input[type=file]")
    .setInputFiles({ name: "test.png", mimeType: "image/png", buffer });
  await p.locator(".photo img").waitFor();
  await p
    .getByRole("checkbox", { name: /use my colleague’s cropped face/i })
    .check();
  await p.getByLabel("Zoom").fill("1.4");
  await p.locator("input[type=checkbox][required]").check();
  await shot(p, "submit");
  await button(p, "Submit for review");
  await p.locator(".nominee .pending").waitFor();
  console.log("Colleague nomination and pending status OK");
  const r = await register(375, "reviewer@example.invalid", "Taylor Evans");
  await r.goto(base + "/#submit");
  assert.equal(
    await r.getByLabel("Character name").inputValue(),
    "Taylor Evans",
  );
  await shot(r, "submit");
  db.prepare("UPDATE players SET reviewer=1 WHERE email=?").run(
    "reviewer@example.invalid",
  );
  await r.goto(base + "/#account");
  await r.reload();
  await link(r, "Review submissions");
  await r.locator(".nominee img").waitFor();
  await shot(r, "queue");
  await button(r, "Approve");
  await r.getByText(/No nominations/).waitFor();
  await p.reload();
  await p.locator(".nominee .approved").waitFor();
  console.log("Mobile self-nomination, reviewer queue and approval OK");
  await p
    .locator("main")
    .getByRole("link", { name: /Play the game/ })
    .click();
  await button(p, "Sales →");
  await button(p, "Pick recommended →");

  await p.locator(".candidate").first().click();
  await button(p, "Design character");
  await p.getByLabel("Community characters").selectOption({ index: 1 });
  await p.locator('.cv img[src$="/face"]').waitFor();
  await button(p, "Hire now");
  await shot(p, "hired");
  await button(p, "Marketing →");
  await button(p, "Pick recommended →");
  await button(p, "Pick recommended →");
  await button(p, "Book venue →");
  // A live career starts at the CEO desk. Supplier and staff cases can vary
  // across seeds, so the navigation is a stable sign that setup is complete.
  await p.locator(".sfnav").waitFor();
  assert.equal(
    await p.getByRole("heading", { name: "The corner deal" }).count(),
    0,
  );
  await p.reload();
  await p.locator(".sfnav").waitFor();
  await button(p, "Team");
  await button(p, "Operations · 1/3");
  await p.getByText("Alex Walker", { exact: false }).first().waitFor();
  await p.locator('img[src$="/face"]').first().waitFor();
  await shot(p, "staffFace");
  await p.goto(base + "/#account");
  await button(p, "Sign out");
  await p.locator(".sunHero").waitFor();
  await p.goto(base + "/play/");
  await p.getByText("Your character", { exact: true }).waitFor();
  await p.goto(base + "/#submit");
  await p.getByLabel("Display name").waitFor();
  await link(p, "Sign in");
  await p.getByRole("heading", { name: "Welcome back." }).waitFor();
  await p.getByLabel("Email address").fill("casey@example.invalid");
  await p.getByLabel("Password").fill(password);
  await button(p, "Sign in");
  await p.getByLabel("Character name").waitFor();
  await link(p, "My account");
  await p.locator(".nominee .approved").waitFor();
  p.once("dialog", (d) => d.accept());
  await button(p, "Withdraw");
  await p.getByText(/No submissions yet/).waitFor();
  await p.goto(base + "/play/");
  await p.locator(".sfnav").waitFor();
  await button(p, "Team");
  await button(p, "Operations · 1/3");
  await p.getByText("Alex Walker", { exact: false }).first().waitFor();
  assert.equal(await p.locator('img[src$="/face"]').count(), 0);
  await p.goto(base + "/#academy");
  await p.getByLabel("Organisation").fill("Bowden Events");
  await p.getByRole("radio", { name: /50 seats/ }).check();
  await button(p, "Request a quote");
  await p.locator(".pendingEnquiry").waitFor();
  await button(p, "Withdraw enquiry");
  await p.getByLabel("Organisation").fill("Bowden Events");
  await p.getByRole("radio", { name: /10 seats/ }).check();
  await button(p, "Request a quote");
  await p.locator(".pendingEnquiry").waitFor();
  const id = db
    .prepare("SELECT id FROM players WHERE email=?")
    .get("casey@example.invalid").id;
  activate(db, id, "test-academy-invoice");
  await p.reload();
  await button(p, "Create invitation link");
  const invite = await p
    .getByLabel("Invitation link", { exact: true })
    .inputValue();
  assert.ok(invite.startsWith(base + "/#academy/join/"));
  await button(r, "Sign out");
  await r.locator(".sunHero").waitFor();
  await r.goto(invite);
  await r.getByLabel("Email address").fill("reviewer@example.invalid");
  await r.getByLabel("Password").fill(password);
  await button(r, "Sign in");
  await r.getByRole("heading", { name: /Join Bowden Events/i }).waitFor();
  await button(r, "Join Academy");
  await r.getByText(/2 of 10 seats/).waitFor();
  await shot(r, "member");
  const posted = await r.request.post(base + "/api/academy/report", {
    headers: { "X-Show-Floor": "player" },
    data: {
      owner: id,
      consent: true,
      show: "Wave Expo",
      season: "Spring 2027",
      profit: 12015,
      team: 77,
      exhibitors: 82,
      visits: 9800,
      sold: 28,
      decisions: 19,
    },
  });
  assert.ok(posted.ok(), await posted.text());
  await p.reload();
  await p.getByText(/£12,015 profit/).waitFor();
  await shot(p, "academyOwner");
  await r.reload();
  await button(r, "Withdraw result");
  await r.getByText("No result shared").waitFor();
  await p.reload();
  await p.getByText(/2 of 10 seats/).waitFor();
  assert.equal(await p.locator(".classReport").count(), 0);
  p.once("dialog", (d) => d.accept());
  await button(p, "Remove learner");
  await p.getByText(/1 of 10 seats/).waitFor();
  assert.equal(await p.getByText("Cancel link", { exact: true }).count(), 0);
  console.log(
    "Passes, Academy quote, licence, invitation, shared report, withdrawal and removal OK",
  );
  assert.deepEqual(errors, []);
  console.log("Approved hiring, persistence, sign in and withdrawal OK");
} catch (error) {
  console.log(errors);
  for (const c of browser?.contexts() || [])
    for (const p of c.pages()) {
      console.log(p.url(), (await p.locator("body").innerText()).slice(0, 450));
      await p.screenshot({
        path: "work/problem" + p.viewportSize().width + ".png",
      });
    }
  throw error;
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
