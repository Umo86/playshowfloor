import { score, certificateSvg } from "../src/sunset/certificateArt.ts";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { isIP } from "node:net";

const path = (id) => "/certificate/" + id;
const escape = (str) =>
  String(str).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );

// Public links use the configured origin only. A local preview cannot become
// a public result through an untrusted request header.
function publicOrigin(input) {
  try {
    const url = new URL(input);
    const host = url.hostname;
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !host.includes(".") ||
      isIP(host) ||
      host.startsWith("[") ||
      /\.(localhost|local|internal)\.?$/i.test(host)
    )
      return "";
    return url.origin;
  } catch {
    return "";
  }
}

function summary(raw, text, fail) {
  const count = (n, max) => {
    if (!Number.isSafeInteger(n) || n < 0 || n > max)
      fail("Check the certificate figures.");
    return n;
  };
  const pounds = (n, min = 0) => {
    if (!Number.isFinite(n) || n < min || n > 1e12)
      fail("Check the certificate amounts.");
    return Math.round(n * 100) / 100;
  };
  const season = text(raw?.season, 32, "the season");
  if (!/^(Spring|Autumn) [0-9]{4,6}$/.test(season))
    fail("Use a completed Spring or Autumn edition.");
  // Explicit allowlist, never save a career, photo, email or user-supplied rank.
  const r = {
    name: text(raw.name, 60, "your CEO name"),
    show: text(raw.show, 80, "the show name"),
    season,
    profit: pounds(raw.profit, -1e12),
    revenue: pounds(raw.revenue),
    team: count(raw.team, 100),
    exhibitors: count(raw.exhibitors, 100),
    sold: count(raw.sold, 1e6),
    visits: count(raw.visits, 1e9),
    registrations: count(raw.registrations, 1e9),
  };
  if (r.profit > r.revenue) fail("Check the profit and revenue.");
  return r;
}

let background;
async function image(result, rank) {
  background ??= sharp(
    fileURLToPath(new URL("../docs/ShowFloor/boardroom.png", import.meta.url)),
  )
    .resize(1600, 840, { fit: "cover" })
    .jpeg({ quality: 88 })
    .toBuffer()
    .then((bytes) => "data:image/jpeg;base64," + bytes.toString("base64"));
  const svg = certificateSvg(result, await background, "", rank);
  return sharp(Buffer.from(svg))
    .resize(1600, 840)
    .jpeg({ quality: 92 })
    .toBuffer();
}

function page(result, rank, score, url) {
  const title = escape(
    result.name + " · " + result.show + " · " + result.season,
  );
  const description = escape(
    "CEO score " +
      score +
      "/100 · " +
      rank +
      " among self-reported public Show Floor results.",
  );
  const canonical = escape(url);
  return `<!doctype html>
<html lang="en-GB"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Show Floor</title>
<link rel="canonical" href="${canonical}">
<meta name="robots" content="noindex">
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Show Floor">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${canonical}/image.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1600">
<meta property="og:image:height" content="840">
<meta property="og:image:alt" content="Show Floor CEO performance certificate for ${title}">
<style>
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at top left,#4b1b43,#150f21 70%);min-height:100vh;color:#fff5e2;font:16px/1.5 system-ui,sans-serif}
main{width:min(1050px,92%);margin:auto;padding:clamp(22px,5vh,76px) 0}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:1.5rem}
b{font-size:clamp(20px,4vw,32px);letter-spacing:-.045em;font-weight:900}
img{width:100%;height:auto;display:block;border-radius:10px;box-shadow:0 16px 62px #0005}
h1{font-size:clamp(20px,3vw,32px);margin:1.5rem 0 .2rem;overflow-wrap:anywhere}
p{margin:.4rem 0;color:#f7d5c4}a{background:#89ffdd;color:#201127;padding:.7rem 1.1rem;border-radius:7px;font-weight:750;text-decoration:none}
a:hover,a:focus-visible{background:#fff5e2}
</style></head>
<body><main><header><b>SHOW FLOOR</b><a href="/play/">Play free →</a></header>
<img width="1600" height="840" src="${canonical}/image.jpg" alt="CEO performance certificate · ${title}">
<h1>${title}</h1><p>${description}</p>
<p>Simulation results supplied by the player. Rankings change as players share or withdraw results.</p>
</main></body></html>`;
}

export function certificates({
  app,
  api,
  db,
  logged,
  small,
  text,
  fail,
  env = process.env,
}) {
  const origin = publicOrigin(env.SITE_URL);
  db.exec(`
    CREATE TABLE IF NOT EXISTS certificates (
      id TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
      result TEXT NOT NULL, score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100),
      created INTEGER NOT NULL, UNIQUE(owner,result)
    );
    CREATE INDEX IF NOT EXISTS by_certificate_score ON certificates(score);
  `);
  const lookup = db.prepare(
    "SELECT id,result,score FROM certificates WHERE id=?",
  );
  const rankOf = db.prepare(`
    SELECT (SELECT COUNT(*)+1 FROM certificates WHERE score>?) AS place,
           (SELECT COUNT(*) FROM certificates) AS total`);
  function link(row) {
    const { place, total } = rankOf.get(row.score);
    const { show, season } = JSON.parse(row.result);
    return {
      id: row.id,
      url: origin + path(row.id),
      show,
      season,
      rank: "#" + place + " of " + total,
    };
  }
  api.get("/certificates", (req, res) => {
    const links = req.player
      ? db
          .prepare(
            "SELECT id,result,score FROM certificates WHERE owner=? ORDER BY created DESC",
          )
          .all(req.player.id)
          .map(link)
      : [];
    res.json({ canPublish: !!origin, signedIn: !!req.player, links });
  });
  const limit = rateLimit({
    windowMs: 60000,
    limit: 30,
    keyGenerator: (req) => String(req.player.id),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Please wait a minute before publishing more results." },
  });
  api.post("/certificates", logged, limit, small, (req, res) => {
    if (!origin) fail("Public sharing needs a configured HTTPS website.", 503);
    if (req.body?.consent !== true)
      fail("Confirm that these results can be shared publicly.");
    const owner = req.player.id;
    if (req.body.playerId !== undefined && req.body.playerId !== owner)
      fail("Your account changed. Sign in again before publishing.", 403);
    const result = summary(req.body.result, text, fail);
    const json = JSON.stringify(result);
    const id = randomBytes(16).toString("hex");
    // Single conditional insert keeps the limit safe across app processes.
    db.prepare(
      `
      INSERT INTO certificates(id,owner,result,score,created)
      SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM certificates WHERE owner=?) < 10
      ON CONFLICT(owner,result) DO NOTHING
    `,
    ).run(id, owner, json, score(result), Date.now(), owner);
    const row = db
      .prepare(
        "SELECT id,result,score FROM certificates WHERE owner=? AND result=?",
      )
      .get(owner, json);
    if (!row)
      fail(
        "You have 10 public results. Withdraw one before publishing another.",
        409,
      );
    res.json(link(row));
  });
  api.delete("/certificates/:id", logged, (req, res) => {
    const { changes } = db
      .prepare("DELETE FROM certificates WHERE id=? AND owner=?")
      .run(req.params.id, req.player.id);
    if (!changes) fail("Certificate unavailable.", 404);
    res.json({ ok: true });
  });

  function published(req, res, next) {
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex");
    const row = origin && lookup.get(req.params.id);
    if (!row)
      return res.status(404).type("text").send("Certificate unavailable.");
    res.locals.card = {
      result: JSON.parse(row.result),
      score: row.score,
      ...link(row),
    };
    next();
  }
  app.get("/certificate/:id", published, (_req, res) => {
    const card = res.locals.card;
    res.type("html").send(page(card.result, card.rank, card.score, card.url));
  });
  const previews = rateLimit({
    windowMs: 60000,
    limit: 60,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  });
  app.get(
    "/certificate/:id/image.jpg",
    published,
    previews,
    async (_req, res) => {
      const card = res.locals.card;
      const bytes = await image(card.result, card.rank);
      if (!lookup.get(card.id)) return res.sendStatus(404);
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
      res.type("jpeg").send(bytes);
    },
  );
}
