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
    await click("Full setup");
    await p.locator(".producer").waitFor();
    await shot("setup");
    await click("Avatar 3");
    await click("Driven");
    await p.getByText("HR risk · High").waitFor();
    await click("Lock Drive");
    await p.getByRole("slider", { name: "Empathy" }).press("ArrowRight");
    assert.equal(
      await p.getByRole("slider", { name: "Drive" }).inputValue(),
      "35",
    );
    await click("Balanced");
    await click("What does my avatar change?");
    await p.getByText(/Pick two specialities/).waitFor();
    await click("Customise character");
    await click("Skin tone · Tone 4");
    await click("Clothes · Coral shirt");
    await click("Rotate avatar");
    await p.getByLabel("Glasses", { exact: true }).selectOption("1");
    await shot("character");
    await click("Save character");
    await click("Customise character");
    assert.equal(
      await p.getByLabel("Glasses", { exact: true }).inputValue(),
      "1",
    );
    assert.equal(
      await p
        .getByRole("button", { name: "Skin tone · Tone 4" })
        .getAttribute("aria-pressed"),
      "true",
    );
    await click("Cancel");
    await click("Continue");
    await p.getByText("Choose your team", { exact: true }).waitFor();
    await shot("team");
    await click("Traits for Emily Harris");
    await click("Driven");
    await p
      .locator(".pickRow .styleResult")
      .getByText("HR risk · High")
      .waitFor();
    await shot("points");
    await click("Balanced");
    await click("Traits for Emily Harris");
    await click("Remove Oliver Grant");
    await click("Hire Oliver Grant");
    await click("Continue");
    await p.getByRole("heading", { name: "Name your show" }).waitFor();
    assert.equal(await p.locator(".setup section input[type=file]").count(), 1);
    const showName = p.getByLabel("Show name", { exact: true });
    const original = await showName.inputValue();
    await showName.fill(" ");
    assert.ok(await p.getByRole("button", { name: "Continue" }).isDisabled());
    await showName.fill(original);
    const preview = p.locator('.setup section img[alt="Show logo"]');
    const originalLogo = await preview.getAttribute("src");
    await p.getByLabel("Show logo file").setInputFiles({
      name: "mark.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="#257d70"/></svg>',
      ),
    });
    await p.waitForFunction((previous) => {
      const src = document
        .querySelector('.setup section img[alt="Show logo"]')
        ?.getAttribute("src");
      return src && src !== previous;
    }, originalLogo);
    await click("Continue");
    await click("Continue");
    assert.equal(await p.locator(".vp-card").count(), 3);
    assert.equal(await p.locator(".vp-week").count(), 13);
    await click("Which week draws a crowd?");
    await p.locator(".adviceAction").click();
    assert.equal(
      await p
        .locator('.vp-week[aria-pressed="true"]')
        .getAttribute("data-kind"),
      "Peak",
    );
    await shot("venue");
    await click("Undo suggestion");
    await click("Continue");
    await click("How should I split the budget?");
    await click("Apply budget");
    await click("Undo suggestion");
    await click("Book venue");
    await p.getByText("What should we tackle first?").waitFor();
    await shot("decision");
    await click("Close");
    await click("Make a decision");
    await p.locator(".ruling").first().click();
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
    await p.getByText("A promise from Sales").waitFor();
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
    await p.getByText("A promise from Sales").waitFor();
    await p.locator(".ruling").last().click();
    await click("Pause");
    await p.locator(".roster button").nth(1).click();
    await click("Recognise good work");
    await click("Close");
    await click("Furnish");
    await p.getByText("Buy · £320").click();
    await click("Close");
    await click("Fast");
    await p.waitForTimeout(800);
    await shot("walking");
    await p.waitForTimeout(500);
    await click("Pause");
    await shot("planning");
    await click("Build show");
    await p.locator(".hall canvas").waitFor();
    await p.waitForTimeout(950);
    if (w === 375) await p.touchscreen.tap(187, 406);
    else await p.mouse.click(683, 410);
    await p.getByText("Stand reserved for the next booking").waitFor();
    await p.locator(".toolshelf button").nth(1).click();
    await p.locator(".buyPack").click();
    await p.getByText("Upgrade to level 2").waitFor();
    await p.locator(".buyPack").click();
    await p.getByText("Upgrade to level 3").waitFor();
    await p.locator(".toolshelf button").nth(3).click();
    await p.locator(".buyPack").click();
    await p.locator(".toolshelf button").last().click();
    await p.locator(".buyPack").click();
    await p.getByText(/Hall extended/).waitFor();
    await p
      .locator(".salesLine")
      .getByText(/[1-9]\d* stand/)
      .waitFor({ timeout: 15000 });
    await shot("builder");
    await click("＋ Zoom in");
    await click("− Full hall");
    await click("← Office");
    await click("Pause");
    for (let i = 0; i < 85; i++) {
      if (await p.locator(".siteStrip").count()) break;
      if (await p.locator(".ruling").count()) {
        await p.locator(".ruling").first().click();
        continue;
      }
      if (await p.getByText("Run to next decision").count()) {
        await click("Run to next decision");
        continue;
      }
      break;
    }
    for (let i = 0; i < 20; i++) {
      if (await p.getByText("Show complete.").count()) break;
      await p.locator(".ruling").first().waitFor();
      if (i === 1) {
        await p.reload();
        await p.getByText("A sick call before the shift").waitFor();
      }
      await p.locator(".ruling").first().click();
      await p.locator(".nextStage").waitFor();
      if ([0, 3, 7].includes(i)) {
        await shot("site" + i);
        await shot("moving" + i);
        await click("Pause floor");
        await click("Full hall");
        await shot("wide" + i);
        await click("Play floor");
        await click("Floor speed");
        await click(i === 3 ? "Aisle view" : "Follow crew");
      }
      if (i === 9) await shot("site9");
      await p.locator(".nextStage").click();
    }
    await p.getByText("Show complete.").waitFor();
    const fits = async (selector) => {
      assert.ok(
        await p
          .locator(selector)
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        selector + " exceeds viewport",
      );
    };
    await p.getByText("Start Autumn 2027").waitFor();
    await shot("spring");
    await fits(".seasonSheet");
    await p.getByLabel("Next venue").selectOption("1");
    await p.getByLabel("Show week").selectOption("39");
    await click("Reopen all");
    assert.equal(
      await p
        .locator(".renewToggle button")
        .last()
        .getAttribute("aria-pressed"),
      "true",
    );
    await p.locator(".renewToggle button").first().click();
    await click("Start Autumn 2027");
    await p.getByText("The autumn buying season", { exact: true }).waitFor();
    await p.reload();
    await p.getByText("The autumn buying season", { exact: true }).waitFor();
    await p.locator(".ruling").first().click();
    await click("Pause");
    await shot("autumn");
    await click("Career");
    await p.getByText("Show history").waitFor();
    await fits(".careerPanel");
    await p
      .locator(".seasonMini")
      .getByText(/Harrogate/)
      .waitFor();
    await shot("season");
    await click("Close");
    for (let i = 0; i < 85; i++) {
      if (await p.locator(".seasonSheet").count()) break;
      if (await p.locator(".ruling").count())
        await p.locator(".ruling").first().click();
      else if (await p.locator(".nextStage").count())
        await p.locator(".nextStage").click();
      else if (await p.getByText("Run to next decision").count())
        await click("Run to next decision");
      else await p.waitForTimeout(250);
    }
    await p.getByText("2027 in review").waitFor();
    assert.equal(await p.locator(".seasonScores tbody tr").count(), 2);
    await p.getByText("Full year").waitFor();
    await shot("year");
    await fits(".seasonSheet");
    await p.reload();
    await p.getByText("2027 in review").waitFor();
    await click("Start Spring 2028");
    await p.getByText("A fresh start for Spring", { exact: true }).waitFor();
    await click("Close");
    await click("Career");
    await p.getByText("Full year").waitFor();
    await shot("archive");
    console.log(
      w,
      "two seasons, booking selections, reload, year-end totals and next Spring history OK",
    );
    assert.deepEqual(errors, []);
    console.log(w, "staff, furniture, fast, site, post-show results OK");
    await p.close();
  }
} finally {
  await browser.close();
}
