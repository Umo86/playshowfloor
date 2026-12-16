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
mkdirSync("work", { recursive: true });
const dir = mkdtempSync(join(tmpdir(), "show-site-"));
const db = openDatabase(dir);
const server = createApp({ db, secure: false }).listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const errors = [];
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (let width of [1366, 390]) {
    let p = await b.newPage({
      viewport: { width, height: width === 390 ? 844 : 820 },
    });
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => errors.push(e.message));
    let snap = async (name) => {
        await p.waitForTimeout(490);
        await p.screenshot({ path: "work/sun-" + width + "-" + name + ".png" });
      },
      click = async (name) =>
        p.getByRole("button", { name, exact: true }).first().click();
    await p.goto(base);
    await snap("web");
    if (width === 1366) {
      const register = await p.request.post(base + "/api/register", {
        headers: { "X-Show-Floor": "player" },
        data: {
          email: "autumn@example.invalid",
          name: "Sam Brown",
          password: randomBytes(16).toString("hex"),
        },
      });
      assert.ok(register.ok(), await register.text());
      db.exec(
        "INSERT INTO show_orders VALUES('test',1,'pro',1500,'fixture',1)",
      );
    }
    await p.addInitScript(() => {
      const next = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = (a) =>
        a instanceof Uint32Array && a.length === 1 ? a.fill(123) : next(a);
    });
    await p.goto(base + "/play/");
    await p
      .getByText("Your character", { exact: true })
      .waitFor({ timeout: 18000 });
    await snap("start");
    const face = p.locator(".identity3 canvas");
    const before = await face.screenshot();
    await p.getByLabel("Sex").selectOption("1");
    await p.getByLabel("Hair style").selectOption("2");
    await p.getByText("More appearance options").click();
    await p.getByLabel("Jacket").selectOption("4");
    await snap("changed");
    assert.ok(!before.equals(await face.screenshot()));
    await click("Sales →");
    for (const d of ["Sales", "Operations", "Marketing", "Content"]) {
      await p.getByRole("heading", { name: d, exact: true }).waitFor();
      if (d === "Sales") await snap("hire");
      if (width === 390) {
        for (let i = 0; i < 3; i++) {
          await p.locator(".candidate").nth(i).click();
          await click("Hire now");
        }
      } else {
        await click("Pick recommended →");
      }
    }
    await p
      .getByRole("heading", { name: "Julie Bennett", exact: true })
      .waitFor();
    await snap("setup");
    if (width === 390) {
      await click("Try a quick show →");
      assert.match(
        await p.locator(".answer .impact").first().innerText(),
        /-£840/,
      );
      for (let i = 0; i < 8; i++) {
        if (i === 5) await click("Skip film →");
        await p.locator(".answer").first().click();
      }
      await snap("practice");
      await click("Back to Julie →");
    }
    await click("Book venue →");

    await p.locator(".atTable").waitFor();
    assert.equal(await p.locator(".figure").count(), 2);
    assert.equal(
      await p.getByText("Next decision", { exact: true }).count(),
      width === 1366 ? 1 : 0,
    );
    await click("Hear from the team →");
    await snap("call");
    await p.locator(".speaker .sfportrait").waitFor();
    await p.locator(".answer").first().click();
    await p.locator(".liveBudget").click();
    await click("£400");
    await click("Close");
    const cash = await p.locator(".figure b").first().innerText();
    if (width === 1366) await click("+1 hour");
    else
      await p
        .locator(".liveBudget")
        .getByText(/Marketing £50/)
        .waitFor({ timeout: 16000 });
    if (await p.locator(".answer").count())
      await p.locator(".answer").first().click();
    await p
      .locator(".liveBudget")
      .getByText(/Marketing £50/)
      .waitFor();
    assert.notEqual(await p.locator(".figure b").first().innerText(), cash);
    await snap("office");
    await p.locator(".figure").first().click();
    await p.getByText("How the forecast adds up").waitFor();
    await snap("cash");
    await click("Close");
    await p.locator(".support summary").click();
    await p.getByRole("button", { name: /Exhibitor help desk/ }).click();
    assert.ok(
      await p
        .getByRole("button", { name: /Exhibitor help desk · Booked/ })
        .isDisabled(),
    );
    await click("More");
    await click("Try a quick show →");
    await p.locator(".answer").first().waitFor();
    await click("Exit practice");
    await click("More");
    await click("Floor plan");
    await snap("plan");
    await click("3D hall");
    await p.waitForTimeout(1200);
    await snap("hall");
    await click("Close");
    await p.reload();
    await p.locator(".sfnav").waitFor();
    if (width === 1366) {
      let report = false,
        movie = false,
        opened = false;
      for (let i = 0; i < 175; i++) {
        await p.waitForTimeout(180);
        if (await p.locator(".dailyPop").count()) {
          if (!report) await snap("daily");
          report = true;
          await p.locator(".dailyPop button").click();
        }
        if (await p.getByText(/Start Autumn with renewals/).count()) break;
        if (await p.locator(".sfmovie").count()) {
          await p.locator("video").evaluate((v) =>
            v.readyState > 0
              ? true
              : new Promise((ok, no) => {
                  v.onloadedmetadata = ok;
                  v.onerror = no;
                }),
          );
          assert.ok(await p.locator("video").evaluate((v) => v.duration > 30));
          movie = true;
          await click("Skip film →");
        } else if (await p.locator(".sfstart").count()) {
          opened = true;
          await snap("opened");
          await click("Take control →");
        } else if (await p.locator(".answer").count()) {
          if (i < 6) await snap("decision-" + i);
          await p.locator(".answer").first().click();
        } else await click("Next decision");
      }
      assert.ok(movie && opened && report);
      await snap("results");
      await click("Start Autumn with renewals →");
      await click("Book venue →");
      await p
        .getByText(/Autumn 2027/)
        .first()
        .waitFor();
    }
    console.log(width, "ok");
    await p.close();
  }
} finally {
  await b.close();
  server.close();
  server.closeAllConnections();
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
assert.deepEqual(errors, []);
