import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import assert from "node:assert/strict";
fs.mkdirSync("work", { recursive: true });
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
    const shot = async (n) => {
      await p.waitForTimeout(800);
      await p.screenshot({ path: "work/" + n + w + ".png" });
    };
    await p.getByText("Play free").waitFor();
    await shot("review");
    await click("Play free");
    await click("Customise character");
    await p.getByLabel("Glasses", { exact: true }).selectOption("1");
    await click("Save character");
    await click("Continue");
    await p
      .locator("input[type=file]")
      .first()
      .setInputFiles({
        name: "mark.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#257d70"/></svg>',
        ),
      });
    await click("Continue");
    await click("Continue");
    assert.equal(await p.locator(".vp-card").count(), 3);
    await click("Continue");
    await click("Book venue");
    await click("Pause");
    await click("Files");
    assert.equal(
      await p.getByRole("button", { name: "Save", exact: true }).count(),
      1,
    );
    await click("Save");
    await p.getByText("Load", { exact: true }).waitFor();
    await click("Close");
    await click("Finance");
    await click("Close");
    await click("Next week");
    await p.reload();
    await p
      .getByText(/Week 51/)
      .first()
      .waitFor();
    console.log(
      w,
      "setup, custom logo, venue, finance, weekly turn, save and reload OK",
    );
    if (process.env.CORE) {
      await p.close();
      continue;
    }
    await p.locator(".roster button").nth(1).click();
    await click("Recognise good work");
    await click("Close");
    await click("Furnish");
    await p.getByText("Buy · £320").click();
    await click("Close");
    await click("Fast");
    await p.waitForTimeout(1400);
    await click("Pause");
    await shot("planning");
    for (
      let i = 0;
      i < 55 && (await p.getByText("Run to next decision").count());
      i++
    )
      await click("Run to next decision");
    await p.getByText("Planning complete.").waitFor();
    assert.equal(await p.getByText("Next edition", { exact: true }).count(), 0);
    assert.deepEqual(errors, []);
    console.log(w, "staff, furniture, fast, planning results OK");
    await p.close();
  }
} finally {
  await browser.close();
}
