import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { pathToFileURL } from "node:url";
import { readFile, mkdir } from "node:fs/promises";
import { initial, sign, encode, decode } from "../src/engine/game.ts";
import { week } from "../src/engine/planning.ts";
import { briefing, rule } from "../src/engine/director.ts";
await mkdir("work", { recursive: true });
const url = pathToFileURL("outputs/Office Review.html").href;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const testImage = await sharp(
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="470"><rect width="500" height="470" fill="#a2dfdb"/><ellipse cx="253" cy="239" rx="171" ry="193" fill="#e69d71"/><path d="M82 192Q75 29 247 27Q426 31 427 205L366 134L249 162L185 130Z" fill="#4c2a1b"/><path d="M178 212v22m154-22v22M196 303q51 54 114 0" stroke="#26212a" stroke-width="18" fill="none" stroke-linecap="round"/><circle cx="135" cy="264" r="22" fill="#ef8055"/><circle cx="366" cy="264" r="22" fill="#ef8055"/></svg>',
  ),
)
  .png()
  .toBuffer();
try {
  for (const width of [375, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: 812 },
      hasTouch: width === 375,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 180));
    });
    p.setDefaultTimeout(12000);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    async function shot(name) {
      await p.waitForTimeout(580);
      await p.screenshot({ path: "work/" + name + width + ".png" });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + " overflow",
      );
    }
    async function load(g) {
      await click("Files");
      await p
        .locator("input[type=file]")
        .first()
        .setInputFiles({
          name: "test-save.json",
          mimeType: "application/json",
          buffer: Buffer.from(encode(g)),
        });
    }
    async function save() {
      await click("Files");
      const request = p.waitForEvent("download");
      await click("Export save");
      const state = decode(
        await readFile(await (await request).path(), "utf8"),
      );
      await click("Close");
      return state;
    }
    try {
      await p.goto(url);
      await click("Play free");
      await click("Full setup");
      await click("Customise character");
      await p.locator('input[aria-label="Character photo"]').setInputFiles({
        name: "sample.png",
        mimeType: "image/png",
        buffer: testImage,
      });
      await p.getByText("Frame the face").waitFor();
      await p.getByLabel("Zoom", { exact: true }).fill("1.08");
      await p.getByLabel("Across", { exact: true }).fill("4");
      await p.getByLabel("Height", { exact: true }).fill("2");
      await p.getByText("Remove photo").waitFor();
      await shot("face");
      await click("Save character");
      await p.getByText("Edit face & character").waitFor();
      await shot("pass");
      await p.reload();
      await p.getByText("Edit face & character").waitFor();
      const src = await p
        .locator('image[href^="data:image/jpeg"]')
        .first()
        .getAttribute("href");
      assert.match(src, /^data:image\/jpeg/);
      await click("Back");
      const g = initial(1742);
      g.face = src;
      sign(g);
      for (let i = 0; i < 8 && g.business.call !== "withdrawal"; i++) {
        if (briefing(g)) rule(g, 0);
        week(g, true);
      }
      assert.equal(g.business.call, "withdrawal");
      await load(g);
      await p
        .getByText(/pulled out/)
        .first()
        .waitFor();
      await shot("withdraw");
      await p.reload();
      await p
        .getByText(/pulled out/)
        .first()
        .waitFor();
      await p.locator(".ruling").nth(1).click();
      await click("Pause");
      await shot("businessOffice");
      await click("Finance");
      await p
        .getByText("Running costs", { exact: true })
        .scrollIntoViewIfNeeded();
      await shot("finance");
      await p.getByText("Employer pensions").waitFor();
      const collect = p.getByRole("button", { name: /Collect £.+ now/ });
      await collect.click();
      assert.equal(await collect.count(), 0);
      await p.getByText(/Early payment discounts/).waitFor();
      await click("Close");
      const after = await save();
      assert.equal(after.stands.length, g.stands.length - 1);
      assert.equal(after.face, src);
      assert.ok(after.paidCosts.staff > 0);
      assert.ok(after.business.earlyDiscount > 0);
      await click("Your character");
      await click("Remove photo");
      await click("Save character");
      assert.equal((await save()).face, "");
      assert.deepEqual(errors, []);
      console.log(
        width,
        "animated face, saved crop, withdrawal, cost ledger and removal OK",
      );
    } catch (e) {
      console.log(errors, (await p.locator("body").innerText()).slice(0, 350));
      await p.screenshot({ path: "work/business-problem.png" });
      throw e;
    }
    await p.close();
  }
} finally {
  await browser.close();
}
