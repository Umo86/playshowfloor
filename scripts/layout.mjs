import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("work", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const width of [1366, 375]) {
    const mobile = width === 375;
    const p = await browser.newPage({
      viewport: { width, height: mobile ? 812 : 820 },
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(12000);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const snap = async (tag) =>
      p.screenshot({ path: "work/" + tag + width + ".png" });
    try {
      await p.goto(pathToFileURL("outputs/Office Review.html").href);
      await click("Quick build");
      await p.locator(".ruling").first().click();
      await click("Floor plan");
      const box = await p.locator(".planBoard").boundingBox(),
        unit = box.width / 84;
      const pos = (x, z) => ({ x: box.x + unit * x, y: box.y + unit * z });
      const cdp = await p.context().newCDPSession(p);
      async function drag(sel, to) {
        const b = await p.locator(sel).first().boundingBox();
        const from = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        if (mobile) {
          for (const [type, points] of [
            ["touchStart", [from]],
            ["touchMove", [to]],
            ["touchEnd", []],
          ])
            await cdp.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: points,
            });
        } else {
          await p.mouse.move(from.x, from.y);
          await p.mouse.down();
          await p.mouse.move(to.x, to.y, { steps: 8 });
          await p.mouse.up();
        }
      }
      await drag(".dragNew", pos(7.5, 8));
      await p.locator(".listed").first().waitFor();
      await drag(".listed", pos(22.5, 8));
      await click("S001");
      await drag(".resizeCorner", pos(26, 10));
      assert.equal(await p.getByLabel("Width (m)").inputValue(), "5");
      await p.getByLabel("Width (m)").fill("6");
      await p.getByLabel("Depth (m)").fill("5");
      await p.getByLabel("£ per m²").fill("425");
      await snap("designer");
      assert.equal(await p.locator(".quote strong").innerText(), "£12,750");
      const loc = await p.locator(".listed").boundingBox();
      assert.ok(Math.abs(loc.x - pos(21, 6).x) < 2);
      await p.locator(".publishPlan").click();
      await p.getByText(/Sold out/).waitFor({ timeout: 22000 });
      await snap("planSold");
      await click("Floor plan");
      await click("S001");
      await p.getByText(/12,750.*Locked/).waitFor();
      await p.reload();
      await click("Build show");
      await click("Floor plan");
      await click("S001");
      await p.getByText(/12,750.*Locked/).waitFor();
      await click("Auto-place");
      await p.getByLabel("Width (m)").fill("5");
      await p.getByLabel("Depth (m)").fill("6");
      await p.getByLabel("£ per m²").fill("305");
      for (let i = 0; i < 8; i++) await click("Duplicate");
      await p.locator(".rateAll").click();
      assert.equal(await p.locator(".listed").count(), 9);
      await snap("portfolio");
      await click("Remove");
      assert.equal(await p.locator(".listed").count(), 8);
      await click("Undo");
      assert.equal(await p.locator(".listed").count(), 9);
      await p.locator(".publishPlan").click();
      await p
        .getByText(/9 available/)
        .first()
        .waitFor();
      assert.deepEqual(errors, []);
      console.log(
        width,
        "Drag, resize, custom quote, sale, lock and reload OK",
      );
    } catch (e) {
      await snap("badplan");
      console.log(errors, (await p.locator("body").innerText()).slice(0, 500));
      throw e;
    }
    await p.close();
  }
} finally {
  await browser.close();
}
