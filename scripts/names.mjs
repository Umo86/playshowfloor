import fs from "node:fs";
const { title } = JSON.parse(fs.readFileSync("app.json", "utf8"));
const safe = title
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");
for (const [f, re] of [
  [
    "ios/App/App/Info.plist",
    /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*/,
  ],
  [
    "android/app/src/main/res/values/strings.xml",
    /(<string name="(?:app_name|title_activity_main)">)[^<]*/g,
  ],
]) {
  fs.writeFileSync(
    f,
    fs.readFileSync(f, "utf8").replace(re, (_, a) => a + safe),
  );
}
