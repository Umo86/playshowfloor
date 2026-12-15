import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { initial, sign, encode } from "../src/engine/game.ts";
import { styles } from "../src/engine/personality.ts";
import { briefing, rule } from "../src/engine/director.ts";
import { week } from "../src/engine/planning.ts";
await mkdir("work", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const director of [true, false]) {
    const width = director ? 375 : 1366;
    const p = await browser.newPage({
      viewport: { width, height: 812 },
      hasTouch: director,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(11500);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    const g = initial();
    const subject = director ? g.director : g.team[0];
    subject.profile = [...styles.Driven];
    sign(g);
    for (
      let i = 0;
      i < 20 && !briefing(g)?.title.startsWith("HR hearing");
      i++
    ) {
      const issue = briefing(g);
      if (issue) rule(g, issue.hr !== undefined ? 1 : 0);
      week(g, true);
    }
    assert.equal(briefing(g)?.hr, director ? -1 : 0);
    assert.equal(subject.warned, true);
    await p.goto(pathToFileURL("outputs/Office Review.html").href);
    await click("Files");
    await p.locator("input[type=file]").setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(encode(g)),
    });
    await p
      .getByText(/HR hearing ·/)
      .first()
      .waitFor();
    await p.screenshot({ path: "work/hearing" + width + ".png" });
    await p.locator(".ruling").nth(1).click();
    if (director) {
      await p
        .getByRole("heading", { name: "Appoint a new director" })
        .waitFor();
      await p.reload();
      await p
        .getByRole("heading", { name: "Appoint a new director" })
        .waitFor();
      assert.ok(
        await p.getByRole("button", { name: "Take charge" }).isDisabled(),
      );
      await p.getByLabel("Your name").fill("Jess Johnson");
      await click("Avatar 4");
      await click("Mentor");
      await click("Take charge");
    } else {
      await p.locator(".roster").waitFor();
      assert.equal(
        await p.getByRole("button", { name: /Emily Harris/ }).count(),
        0,
      );
      await click("Team");
      await p.getByText(/Hire · Sales/).click();
      const desk = p.getByRole("dialog", { name: "Team" });
      assert.ok(
        await desk
          .getByText(/George Foster/)
          .first()
          .isVisible(),
      );
      assert.equal(await desk.getByText(/Emily Harris/).count(), 0);
      await click("Close");
    }
    await click("Files");
    const download = p.waitForEvent("download");
    await click("Export save");
    const saved = JSON.parse(
      await readFile(await (await download).path(), "utf8"),
    );
    assert.equal(saved.player, director ? "Jess Johnson" : g.player);
    if (director) assert.deepEqual(saved.director.profile, styles.Mentor);
    assert.equal(saved.team.length, director ? 7 : 6);
    if (!director) assert.ok(saved.dismissed.includes(0));
    assert.deepEqual(saved.stands, g.stands);
    assert.equal(saved.week, g.week);
    assert.equal(saved.replacement, false);
    assert.deepEqual(errors, []);
    console.log(
      width,
      director
        ? "Appointment, reload and continued show verified"
        : "Dismissal, roster and hiring list verified",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
