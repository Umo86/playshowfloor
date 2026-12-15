import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const tab = await browser.newPage();
  for (const root of [
    "ios/App/App/Assets.xcassets",
    "android/app/src/main/res",
  ]) {
    for (const name of fs
      .readdirSync(root, { recursive: true })
      .filter(
        (p) => p.endsWith(".png") && /(splash|ic_launcher|AppIcon)/i.test(p),
      )) {
      const file = path.join(root, name),
        bytes = fs.readFileSync(file);
      const data = await tab.evaluate(
        ([w, h, splash, adaptive]) => {
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const p = c.getContext("2d", { alpha: false });
          p.fillStyle = "#09675c";
          p.fillRect(0, 0, w, h);
          p.translate(w / 2, h / 2);
          const s =
            (Math.min(w, h) * (splash ? 0.32 : adaptive ? 0.76 : 1)) / 512;
          p.scale(s, s);
          p.translate(-256, -256);
          p.fillStyle = "#fffaf0";
          p.fill(new Path2D("M86 211L256 89L426 211L389 238L256 144L123 238Z"));
          for (const x of [111, 235, 359]) p.fillRect(x, 248, 42, 142);
          p.fillRect(92, 391, 328, 28);
          p.fillStyle = "#ffaf50";
          for (const x of [160, 287]) p.fillRect(x, 258, 65, 132);
          return c.toDataURL().split(",")[1];
        },
        [
          bytes.readUInt32BE(16),
          bytes.readUInt32BE(20),
          /splash/i.test(name),
          /foreground/.test(name),
        ],
      );
      fs.writeFileSync(file, Buffer.from(data, "base64"));
    }
  }
} finally {
  await browser.close();
}
