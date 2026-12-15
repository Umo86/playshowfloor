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
  for (const w of process.argv[2] ? [+process.argv[2]] : [1366, 375]) {
    const p = await browser.newPage({
      viewport: { width: w, height: w < 500 ? 812 : 820 },
      hasTouch: w < 500,
    });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    const click = async (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const shot = async (key) => {
      await p.waitForTimeout(650);
      await p.screenshot({ path: "work/" + key + w + ".png" });
    };
    const val = (sel) => p.locator(sel).first().innerText();
    await p.goto(
      process.env.URL || pathToFileURL("outputs/Office Review.html").href,
    );
    await click("Play free");
    await shot("launch");
    await click("Book venue");
    await p.locator(".deskNext").waitFor();
    await shot("simple");
    const cash = await val(".deskMoney b");
    const profit = await val(".deskMoney strong");
    await click("Finance");
    await p.locator(".moneyRates button").last().click();
    await shot("finance");
    await click("Close");
    assert.notEqual(await val(".deskMoney strong"), profit);
    await click("Office");
    await shot("shop");
    const buy = p.locator(".officeItem button:enabled").first();
    if (await buy.count()) {
      await buy.click();
      assert(
        (await val(".officeItem:has(.installed) [role=status]:not(:empty)"))
          .length > 3,
      );
    }
    await click("Close");
    await click("Crew");
    await p.locator(".crewRow").first().click();
    await shot("care");
    await click("Send on holiday");
    assert.match(await val(".crewItem"), /holiday/i);
    await p.locator(".crewRow").nth(1).click();
    const levels = p.locator(".crewItem").nth(1).locator(".crewLevel b");
    const energy = Number(await levels.first().innerText());
    await click("Tea and a breather · £35");
    assert.equal(
      await p.getByRole("button", { name: "Tea and a breather · £35" }).count(),
      0,
    );
    assert.equal(Number(await levels.first().innerText()), energy);
    await shot("queued");
    await click("Close");
    assert.notEqual(await val(".deskMoney b"), cash);
    await p.reload();
    await click("Crew");
    assert.match(await val(".crewItem"), /holiday/i);
    await click("Advance 1 hour");
    assert.equal(Number(await levels.first().innerText()), energy + 1);
    await p.locator(".crewRow").nth(1).click();
    const focus = Number(await levels.nth(1).innerText());
    await click("Have a proper chat");
    await click("Advance 1 hour");
    assert.equal(Number(await levels.nth(1).innerText()), focus - 1);
    await click("Close");
    await click("Advance 1 week");
    await click("Crew");
    assert.doesNotMatch(await val(".crewItem"), /holiday/i);
    await click("Close");
    await click("Floor plan");
    await p.locator(".builderTop").waitFor();
    await shot("builder");
    await click("Floor plan");
    await p.locator(".floorEditor").waitFor();
    await shot("editplan");
    const plotted = await p.locator(".mapPiece.facility").first().boundingBox();
    assert(
      Math.abs(plotted.width - plotted.height) < 1,
      "Facility extends into the aisle",
    );
    await click("Fill space");
    assert((await p.locator(".mapPiece.listed").count()) > 100);
    await click("Undo");
    assert.equal(await p.locator(".mapPiece.listed").count(), 0);
    await click("Cancel");
    await click("← Office");
    let decisions = 0,
      life = 0,
      quotes = 0,
      programme = 0,
      standView = 0;
    for (let i = 0; i < 26; i++) {
      await p.locator(".deskNext, .deskChoice, .showReceipt").first().waitFor();
      if (await p.locator(".showReceipt").count()) break;
      if (await p.locator(".deskChoice:not(.deskExpand)").count()) {
        const title = await val(".deskCall h2");
        console.log(w, title);
        if (/pay rise|surgery|baby|ill|sick|unwell/i.test(title)) life++;
        await shot("choice" + decisions + "-");
        assert.equal(await p.locator(".deskChoice").count(), 2);
        decisions++;
        if (/pulled out/.test(title)) {
          assert(title.includes(await val(".salesPin strong")));
          await p.locator(".salesDrawing [role=button]").first().click();
          await click("View office");
          await click("View hall");
          standView++;
        }
        if (
          await p
            .getByRole("button", { name: "Compare all six services" })
            .count()
        ) {
          await click("Compare all six services");
          assert.equal(await p.locator(".bidSheet fieldset").count(), 6);
          await p
            .locator(".bidSheet fieldset")
            .first()
            .locator("button")
            .last()
            .click();
          await p
            .locator(".bidSheet fieldset")
            .nth(2)
            .locator("button")
            .last()
            .click();
          await shot("proposals");
          await click("Book suppliers");
          quotes++;
          await click("Finance");
          await p.locator(".signedQuotes summary").click();
          assert.equal(await p.locator(".signedQuotes>div").count(), 6);
          await click("Close");
        } else {
          if (await p.getByText("Run the event", { exact: false }).count())
            programme++;
          await p.locator(".deskChoice").first().click();
        }
      } else await p.locator(".deskNext").click();
    }
    assert(life >= 1 && decisions <= 10 && decisions >= 8);
    assert.deepEqual([quotes, programme, standView], [1, 1, 1]);
    await p.locator(".showReceipt").waitFor();
    await shot("receipt");
    await click("Start Autumn 2027");
    await p.locator(".deskNext").waitFor();
    await p.reload();
    await p.locator(".deskNext").waitFor();
    assert.match(await val(".deskName"), /Autumn 2027/i);
    assert.deepEqual(errors, []);
    console.log(w, "passed", decisions, "decisions");
    await p.close();
  }
} finally {
  await browser.close();
}
