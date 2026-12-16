import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import { once } from "node:events";
const srv = http.createServer((req, res) => {
  if (req.url === "/") {
    res.setHeader("Content-Type", "text/html");
    return res.end(
      '<!doctype html><body><script type="module" src="/cinema/film.js"></script>',
    );
  }
  if (
    !/^\/(node_modules\/three\/build\/[a-z.]+js|docs\/ShowFloor\/menu.png|cinema\/(film.js|line[0-9]+.wav|timeline.json))$/.test(
      req.url,
    )
  ) {
    return res.writeHead(404).end();
  }
  res.setHeader(
    "Content-Type",
    req.url.endsWith("js")
      ? "text/javascript"
      : req.url.endsWith("png")
        ? "image/png"
        : "audio/wav",
  );
  fs.createReadStream("." + req.url).pipe(res);
});
srv.listen(0, "127.0.0.1");
await once(srv, "listening");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
});
try {
  let page = await browser.newPage();
  page.on("pageerror", (e) => console.warn(e.stack || e));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await page.goto("http://127.0.0.1:" + srv.address().port);
  await page.waitForFunction(() => !!window.frame, null, { timeout: 12000 });
  fs.mkdirSync("cinema/cut2", { recursive: true });
  const full = process.argv.includes("--full");
  for (let i of full
    ? Array.from(
        { length: await page.evaluate(() => window.framesCount) },
        (_, i) => i,
      )
    : [54, 128, 269, 445, 579, 658]) {
    let data = await page.evaluate((t) => window.frame(t), i / 24);
    fs.writeFileSync("cinema/cut2/" + i + ".jpg", Buffer.from(data, "base64"));
    if (!full || i % 24 === 0) console.log(i);
  }
} finally {
  await browser.close();
  srv.close();
}
