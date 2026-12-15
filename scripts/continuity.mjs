import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { initial, sign, encode, money } from "../src/engine/game.ts";
import { rule } from "../src/engine/director.ts";
import { publish, draft } from "../src/engine/layout.ts";
import { liveSales } from "../src/engine/tycoon.ts";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const g = initial();
  sign(g);
  rule(g, 0);
  const plot = (n, x, rate) => ({
    id: -1000 - n,
    x,
    z: 1,
    k: 0,
    r: 0,
    plot: { number: n, w: 4, d: 4, rate },
  });
  assert.ok(publish(g, [...draft(g), plot(1, 1, 410), plot(2, 2, 320)]));
  liveSales(g, 6);
  money(g, -390000);
  assert.equal(g.stands.length, 1);
  await p.goto(pathToFileURL("outputs/Office Review.html").href);
  await click("Files");
  await p
    .locator("input[type=file]")
    .setInputFiles({
      name: "career.json",
      mimeType: "application/json",
      buffer: Buffer.from(encode(g)),
    });
  await click("Inbox");
  p.once("dialog", (d) => d.accept());
  await p.getByRole("button", { name: /Cancel show/ }).click();
  await p.getByText("Show cancelled", { exact: true }).waitFor();
  await p.locator(".partnerNote").waitFor();
  await p.reload();
  await click("Start Autumn 2027");
  await p.getByText("The autumn buying season", { exact: true }).waitFor();
  await click("Close");
  await click("Files");
  const download = p.waitForEvent("download");
  await click("Export save");
  const saved = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  assert.equal(saved.season, "Autumn");
  assert.equal(saved.career[0].finished, false);
  assert.equal(saved.career.length, 1);
  assert.ok(saved.cash >= 300000);
  assert.equal(saved.stands.length, 0);
  assert.equal(saved.customPlan, true);
  assert.deepEqual(
    saved.items.filter((i) => i.plot && i.id < 0).map((i) => i.plot.rate),
    [410, 320],
  );
  await click("Close");
  await click("Build show");
  await click("Floor plan");
  assert.equal(await p.locator(".listed").count(), 2);
  assert.deepEqual(errors, []);
  console.log(
    "Import, cancellation, recovery, reload, export and both custom stands verified.",
  );
} finally {
  await browser.close();
}
