import fs from "node:fs";
fs.mkdirSync("outputs", { recursive: true });
const dir = process.argv[2] === "free" ? "dist-free" : "dist";
let html = fs.readFileSync(dir + "/index.html", "utf8");
html = html
  .replace(
    /<script[^>]*src="([^"]+)"[^>]*><\/script>/g,
    (_, p) =>
      '<script type="module">' +
      fs
        .readFileSync(dir + "/" + p, "utf8")
        .replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link[^>]*href="([^"]+\.css)"[^>]*>/g,
    (_, p) => "<style>" + fs.readFileSync(dir + "/" + p, "utf8") + "</style>",
  );
if (html.length < 400000) throw Error("Not bundled");
fs.writeFileSync("outputs/Office Review.html", html);
