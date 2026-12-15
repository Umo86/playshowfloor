import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";

import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const w of process.argv[2] ? [+process.argv[2]] : [1366, 375]) {
    const p = await browser.newPage({
      viewport: { width: w, height: w === 375 ? 812 : 820 },
      hasTouch: w === 375,
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      process.env.URL || pathToFileURL("outputs/Office Review.html").href,
    );
    const click = async (name) =>
      p.getByRole("button", { name, exact: true }).first().click();

    await p.getByText("Play free").waitFor();

    await click("Quick build");
    await p.locator(".ruling").first().click();
    await p.locator(".buyPack").click();
    await p
      .locator(".salesLine")
      .getByText(/1 stand/)
      .waitFor({ timeout: 20000 });
    await click("Next week");
    await p.locator(".ruling").first().waitFor();
    await p.locator(".ruling").first().click();
    await click("← Office");
    await click("Pause");
    await p.reload();
    await p.getByText("Build show").waitFor();
    await click("Build show");
    await p
      .locator(".salesLine")
      .getByText(/[1-9]\d* stand/)
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      w,
      "Quick build, timed booking, next decision, save and reload OK",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
