import { commerce } from "./commerce.mjs";
import { academy } from "./academy.mjs";
import { certificates } from "./certificates.mjs";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import sharp from "sharp";
import { createHash, randomBytes, timingSafeEqual, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { openDatabase } from "./db.mjs";

const SESSION_MS = 7 * 86400000;
const hashToken = (value) => createHash("sha256").update(value).digest("hex");
const derive = promisify(scrypt);
const key = (password, salt) =>
  derive(password, salt, 64, {
    N: 65536,
    r: 8,
    p: 2,
    maxmem: 96 * 1024 * 1024,
  });
const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status, expected: true });
};
function text(value, max, label) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.trim().length > max ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    fail("Check " + label + " and try again.");
  return value.trim();
}
async function portrait(input) {
  if (typeof input !== "string" || input.length > 7000000)
    fail("Choose a photo under 5 MB.");
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(
    input,
  );
  if (!match) fail("Use a JPG, PNG or WebP photo.");
  try {
    const bytes = Buffer.from(match[2], "base64");
    if (bytes.length > 5 * 1024 * 1024) throw Error();
    const image = sharp(bytes, {
      limitInputPixels: 25000000,
      failOn: "warning",
    });
    const info = await image.metadata();
    if (info.format !== match[1] || (info.pages ?? 1) > 1) throw Error();
    return await image
      .rotate()
      .resize(640, 640, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fffdf6" })
      .jpeg({ quality: 86 })
      .toBuffer();
  } catch {
    fail("Use a single JPG, PNG or WebP photo up to 5 MB and 25 megapixels.");
  }
}
export function createApp({
  db = openDatabase(),
  billing = {},
  secure = process.env.NODE_ENV === "production",
} = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "script-src": ["'self'"],
          "style-src": ["'self'", "'unsafe-inline'"],
          "img-src": ["'self'", "data:", "blob:"],
          "font-src": ["'self'", "data:"],
          "object-src": ["'none'"],
          "frame-ancestors": ["'none'"],
          "upgrade-insecure-requests": secure ? [] : null,
        },
      },
      strictTransportSecurity: secure ? undefined : false,
    }),
  );
  const api = express.Router();
  const cookie = secure ? "__Host-showfloor" : "sf_session";
  const cookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
  };
  const authLimit = rateLimit({
    windowMs: 15 * 60000,
    limit: 24,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Please wait a few minutes before trying again." },
  });
  const uploadLimit = rateLimit({
    windowMs: 3600000,
    limit: 18,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Upload limit reached. Try again in an hour." },
  });
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && req.method !== "HEAD") {
      if (req.get("X-Show-Floor") !== "player" || !req.is("application/json"))
        return fail("Open the form on the Show Floor website.", 403);
      const origin = req.get("Origin");
      const expected = (secure ? "https://" : "http://") + req.get("host");
      if (
        (origin && origin !== expected) ||
        req.get("Sec-Fetch-Site") === "cross-site"
      )
        return fail("This request must come from the game website.", 403);
    }
    const token = (req.headers.cookie || "")
      .split(/;\s*/)
      .find((pair) => pair.startsWith(cookie + "="))
      ?.slice(cookie.length + 1);
    if (token) {
      req.sessionHash = hashToken(token);
      req.player = db
        .prepare(
          "SELECT p.id,p.name,p.email,p.reviewer FROM sessions s JOIN players p ON p.id=s.owner WHERE s.token=? AND s.expires>?",
        )
        .get(req.sessionHash, Date.now());
    }
    next();
  });
  function logged(req, res, next) {
    if (!req.player) fail("Please sign in first.", 401);
    next();
  }
  function reviewer(req, res, next) {
    if (!req.player?.reviewer) fail("Reviewer access required.", 403);
    next();
  }
  function signIn(req, res, id) {
    const token = randomBytes(32).toString("hex");
    db.prepare("DELETE FROM sessions WHERE token=? OR expires<=?").run(
      req.sessionHash || "",
      Date.now(),
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      hashToken(token),
      id,
      Date.now() + SESSION_MS,
    );
    res.cookie(cookie, token, { ...cookieOptions, maxAge: SESSION_MS });
    res.json({
      player: db
        .prepare("SELECT id,name,email,reviewer FROM players WHERE id=?")
        .get(id),
    });
  }
  const small = express.json({ limit: "12kb" });
  academy({ api, logged, small, db, fail, text });
  certificates({ app, api, logged, small, db, fail, text, env: billing.env });
  commerce({
    app,
    api,
    logged,
    small,
    db,
    fail,
    portrait,
    uploadLimit,
    ...billing,
  });
  api.get("/session", (req, res) => res.json({ player: req.player ?? null }));
  api.post(["/register", "/login"], authLimit, small, async (req, res) => {
    const body = req.body ?? {};
    const email = text(body.email, 254, "your email").toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      fail("Enter a valid email address.");
    if (
      typeof body.password !== "string" ||
      body.password.length < 12 ||
      body.password.length > 128
    )
      fail("Use 12 to 128 characters for your password.");
    if (req.path === "/register") {
      const name = text(body.name, 48, "your display name");
      const salt = randomBytes(16).toString("hex");
      const password =
        salt + ":" + (await key(body.password, salt)).toString("hex");
      const result = db
        .prepare(
          "INSERT INTO players(name,email,password,created) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING",
        )
        .run(name, email, password, Date.now());
      if (!result.changes)
        fail("This email already has an account. Sign in instead.", 409);
      return signIn(req, res, result.lastInsertRowid);
    }
    const player = db
      .prepare("SELECT id,password FROM players WHERE email=?")
      .get(email);
    const [salt, digest] = player?.password.split(":") ?? ["unregistered", ""];
    const actual = await key(body.password, salt);
    if (!player || !timingSafeEqual(actual, Buffer.from(digest, "hex")))
      fail("Email or password incorrect.", 401);
    signIn(req, res, player.id);
  });
  api.post("/logout", (req, res) => {
    db.prepare("DELETE FROM sessions WHERE token=?").run(req.sessionHash || "");
    res.clearCookie(cookie, cookieOptions);
    res.json({ ok: true });
  });
  const rosterFields =
    "id,name,title,department,skills,avatar,EXISTS(SELECT 1 FROM character_faces f WHERE f.character=characters.id) AS hasFace";
  const reviewFields =
    rosterFields + ",subject,consent,status,photo IS NOT NULL AS hasPhoto";
  function rows(q, ...args) {
    return db
      .prepare(q)
      .all(...args)
      .map(({ hasFace, ...r }) => ({
        ...r,
        ...(hasFace ? { hasFace: true } : {}),
        skills: JSON.parse(r.skills),
      }));
  }
  api.get("/roster", logged, (_, res) =>
    res.json(
      rows(
        "SELECT " +
          rosterFields +
          " FROM characters WHERE status='approved' ORDER BY id DESC",
      ),
    ),
  );
  api.get("/characters", logged, (req, res) =>
    res.json(
      rows(
        "SELECT " +
          reviewFields +
          " FROM characters WHERE owner=? ORDER BY id DESC",
        req.player.id,
      ),
    ),
  );
  api.post(
    "/characters",
    logged,
    uploadLimit,
    express.json({ limit: "7mb" }),
    async (req, res) => {
      const body = req.body ?? {};
      if (body.permission !== true)
        fail("Please confirm permission before submitting.");
      if (!["self", "colleague"].includes(body.subject))
        fail("Choose yourself or a colleague.");
      const name = text(body.name, 60, "the character name"),
        title = text(body.title, 72, "the job title");
      if (![0, 1, 2, 3].includes(body.department)) fail("Select a department.");
      if (!Number.isInteger(body.avatar) || body.avatar < 0 || body.avatar > 5)
        fail("Choose a portrait.");
      if (
        !Array.isArray(body.skills) ||
        body.skills.length < 1 ||
        body.skills.length > 6
      )
        fail("List one to six skills.");
      const skills = [
        ...new Set(body.skills.map((v) => text(v, 42, "each skill"))),
      ];
      const photo = await portrait(body.photo);
      // Only new, separately authorised crops are eligible for use on a model.
      const face =
        body.shareFace === true
          ? await sharp(photo)
              .resize(256, 256, { fit: "cover" })
              .jpeg({ quality: 90 })
              .toBuffer()
          : null;
      db.exec("BEGIN");
      try {
        const result = db
          .prepare(
            "INSERT INTO characters (owner,subject,name,title,department,skills,avatar,photo,consent) VALUES(?,?,?,?,?,?,?,?,?)",
          )
          .run(
            req.player.id,
            body.subject,
            name,
            title,
            body.department,
            JSON.stringify(skills),
            body.avatar,
            photo,
            Date.now(),
          );
        if (face)
          db.prepare(
            "INSERT INTO character_faces(character,image) VALUES(?,?)",
          ).run(result.lastInsertRowid, face);
        db.exec("COMMIT");
        res.status(201).json({ id: result.lastInsertRowid, status: "pending" });
      } catch (e) {
        if (db.isTransaction) db.exec("ROLLBACK");
        throw e;
      }
    },
  );
  api.get("/characters/:id/photo", logged, (req, res) => {
    const row = db
      .prepare("SELECT photo FROM characters WHERE id=? AND (owner=? OR ?=1)")
      .get(req.params.id, req.player.id, req.player.reviewer);
    if (!row?.photo) fail("Photo unavailable.", 404);
    res.type("image/jpeg").send(Buffer.from(row.photo));
  });
  api.get("/characters/:id/face", logged, (req, res) => {
    const row = db
      .prepare(
        "SELECT image FROM character_faces JOIN characters ON id=character WHERE id=? AND status='approved'",
      )
      .get(req.params.id);
    if (!row?.image) fail("Portrait unavailable.", 404);
    res.type("image/jpeg").send(Buffer.from(row.image));
  });
  api.delete("/characters/:id", logged, (req, res) => {
    const result = db
      .prepare("DELETE FROM characters WHERE id=? AND owner=?")
      .run(req.params.id, req.player.id);
    if (!result.changes) fail("Character not found.", 404);
    res.json({ ok: true });
  });
  api.get("/review", reviewer, (req, res) =>
    res.json(
      rows(
        "SELECT " +
          reviewFields +
          " FROM characters WHERE status='pending' AND owner<>? ORDER BY id",
        req.player.id,
      ),
    ),
  );
  api.post("/review/:id", reviewer, small, (req, res) => {
    const status = req.body?.status;
    if (!["approved", "declined"].includes(status))
      fail("Choose approve or decline.");
    const result = db
      .prepare(
        "UPDATE characters SET status=?,reviewed_by=?,reviewed=?,photo=NULL WHERE id=? AND status='pending' AND owner<>?",
      )
      .run(status, req.player.id, Date.now(), req.params.id, req.player.id);
    if (!result.changes)
      fail("No pending nomination from another player was found.", 404);
    if (status === "declined")
      db.prepare("DELETE FROM character_faces WHERE character=?").run(
        req.params.id,
      );
    res.json({ ok: true });
  });
  api.use((req, res) => res.status(404).json({ error: "Unknown request." }));
  app.use("/api", api);
  app.use(
    "/play",
    express.static(fileURLToPath(new URL("../dist/", import.meta.url))),
  );
  app.use(
    express.static(fileURLToPath(new URL("../dist-site/", import.meta.url))),
  );
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    res.status(status).json({
      error: err.expected
        ? err.message
        : status === 413
          ? "Upload too large. Use a photo up to 5 MB."
          : status === 400
            ? "Invalid request."
            : "The service could not complete that request.",
    });
  });
  return app;
}
