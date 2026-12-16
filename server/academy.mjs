import { createHash, randomBytes } from "node:crypto";
import { rateLimit } from "express-rate-limit";

const plans = new Map([
  [10, 499],
  [50, 1499],
  [100, 2499],
  [0, null],
]);
const hash = (code) => createHash("sha256").update(code).digest("hex");
const pending = (db, player) =>
  db
    .prepare(
      "SELECT organisation, seats, created FROM academy_requests WHERE owner=?",
    )
    .get(player);
const membership = (db, player) =>
  db
    .prepare(
      `
  SELECT l.owner, l.organisation, l.seats, l.expires, l.invite_expires,
    (SELECT COUNT(*) FROM academy_seats WHERE owner=l.owner) AS used
  FROM academy_seats s JOIN academy_licences l ON l.owner=s.owner
  WHERE s.player=?`,
    )
    .get(player);

// The owner and staff occupy real seats. Membership is unique per account.
// Acquire the write lock before checking capacity, including across processes.
function transaction(db, work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}

export function academyAccess(db, playerId) {
  const school = playerId && membership(db, playerId);
  return {
    active: !!school && school.expires > Date.now(),
    owner: school?.owner ?? null,
    organisation: school?.organisation ?? null,
    expires: school?.expires ?? null,
  };
}

// Local operator commands only. Never accept a browser's claim of payment.
export function requests(db) {
  return db
    .prepare(
      `
    SELECT r.owner, r.organisation, p.email, r.seats, r.created
    FROM academy_requests r JOIN players p ON p.id=r.owner ORDER BY r.created
  `,
    )
    .all()
    .map((row) => ({
      ...row,
      created: new Date(row.created).toISOString(),
      annualGBP: plans.get(row.seats) ?? "Enterprise quote",
    }));
}

function nextYear(ms) {
  const date = new Date(ms);
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  // Keep a 29 February anniversary in February on non-leap years.
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.getTime();
}

// Call once per verified paid invoice, using the organisation's pending request.
// Renewal keeps the current anniversary and cannot displace existing members.
export function activate(db, owner, invoice, enterpriseSeats) {
  if (
    !Number.isSafeInteger(owner) ||
    owner < 1 ||
    typeof invoice !== "string" ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{2,79}$/.test(invoice)
  ) {
    throw Error(
      "Provide the owner ID and its paid invoice reference (3–80 characters).",
    );
  }
  return transaction(db, () => {
    if (
      db
        .prepare("SELECT 1 FROM academy_invoices WHERE reference=?")
        .get(invoice)
    ) {
      throw Error("That invoice was already applied.");
    }
    const request = pending(db, owner);
    if (!request) throw Error("No pending Academy request for that player.");
    const seats = request.seats || enterpriseSeats;
    if (request.seats && enterpriseSeats !== undefined)
      throw Error("Use the requested seat count for a standard plan.");
    if (
      !request.seats &&
      (!Number.isInteger(seats) || seats < 101 || seats > 1000)
    )
      throw Error(
        "Enter the agreed enterprise capacity between 101 and 1,000 seats.",
      );
    const current = membership(db, owner);
    if (
      current &&
      (current.owner !== owner || current.organisation !== request.organisation)
    )
      throw Error("This account already belongs to another organisation.");
    if (current && current.used > seats)
      throw Error("Free enough seats before switching plans.");
    const now = Date.now();
    const expires = nextYear(Math.max(now, current?.expires ?? 0));
    db.prepare(
      `
      INSERT INTO academy_licences (owner,organisation,seats,expires) VALUES(?,?,?,?)
      ON CONFLICT(owner) DO UPDATE SET seats=excluded.seats, expires=excluded.expires,
        invitation=NULL, invite_expires=NULL
    `,
    ).run(owner, request.organisation, seats, expires);
    if (!current)
      db.prepare("INSERT INTO academy_seats(player,owner) VALUES(?,?)").run(
        owner,
        owner,
      );
    db.prepare("INSERT INTO academy_invoices VALUES(?,?,?,?,?)").run(
      invoice,
      owner,
      seats,
      now,
      expires,
    );
    db.prepare("DELETE FROM academy_requests WHERE owner=?").run(owner);
    return { owner, organisation: request.organisation, seats, expires };
  });
}
export function stop(db, owner) {
  if (!Number.isSafeInteger(owner) || owner < 1)
    throw Error("Provide a valid owner ID.");
  const { changes } = db
    .prepare(
      `
    UPDATE academy_licences SET expires=MIN(expires,?), invitation=NULL, invite_expires=NULL
    WHERE owner=?
  `,
    )
    .run(Date.now(), owner);
  if (!changes) throw Error("No Academy licence for that player.");
}

function dashboard(db, player) {
  const row = membership(db, player);
  const request = pending(db, player) ?? null;
  if (!row) return { request, school: null, members: [] };
  const { owner, organisation, expires, used, seats } = row;
  const active = expires > Date.now();
  const isOwner = owner === player;
  const inviteExpires =
    active && isOwner && row.invite_expires > Date.now()
      ? row.invite_expires
      : null;
  // Expired owners may free seats before requesting a smaller plan. Only
  // current licence holders can read another person's shared figures.
  const members = db
    .prepare(
      `
    SELECT p.id, p.name, CASE WHEN s.player=? OR ?=1 THEN s.report END AS report
    FROM academy_seats s JOIN players p ON s.player=p.id
    WHERE s.owner=? AND (s.player=? OR ?=1) ORDER BY p.id
  `,
    )
    .all(player, Number(active), owner, player, Number(isOwner))
    .map((m) => ({
      ...m,
      report: m.report ? JSON.parse(m.report) : null,
    }));
  return {
    request,
    school: {
      owner,
      organisation,
      expires,
      active,
      seats,
      used,
      isOwner,
      inviteExpires,
    },
    members,
  };
}

// Mount behind the same cookie, origin and request-header checks as the game.
export function academy({ api, logged, small, db, fail, text }) {
  api.get("/academy/access", (req, res) =>
    res.json(academyAccess(db, req.player?.id)),
  );
  api.get("/academy", logged, (req, res) =>
    res.json(dashboard(db, req.player.id)),
  );

  const limit = rateLimit({
    windowMs: 15 * 60000,
    limit: 100,
    keyGenerator: (req) => String(req.player.id),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Please wait a few minutes before trying again." },
  });
  function post(path, work) {
    api.post("/academy/" + path, logged, limit, small, (req, res) => {
      const result = transaction(db, () => work(req.player.id, req.body ?? {}));
      res.json(result ?? { ok: true });
    });
  }
  function asOwner(id) {
    const school = membership(db, id);
    if (!school || school.owner !== id)
      fail("Only the Academy owner can manage seats.", 403);
    return school;
  }
  function revoke(owner) {
    db.prepare(
      "UPDATE academy_licences SET invitation=NULL, invite_expires=NULL WHERE owner=?",
    ).run(owner);
  }
  function invitation(code) {
    if (typeof code !== "string" || !/^[a-f0-9]{32}$/i.test(code))
      fail("Check the invitation code and try again.");
    const now = Date.now();
    const school = db
      .prepare(
        `
      SELECT owner, organisation FROM academy_licences
      WHERE invitation=? AND invite_expires>? AND expires>?
    `,
      )
      .get(hash(code.toLowerCase()), now, now);
    if (!school)
      fail("This invitation is no longer valid. Ask for a new link.", 404);
    return school;
  }
  post("request", (id, body) => {
    const organisation = text(body.organisation, 90, "the organisation name");
    const seats = body.seats;
    if (!plans.has(seats)) fail("Choose a licence size.");
    const current = membership(db, id);
    if (current && current.owner !== id)
      fail("Leave your current Academy before requesting a licence.", 409);
    if (current && current.organisation !== organisation)
      fail("Use your existing organisation name to renew.");
    if (current && seats && seats < current.used)
      fail("Free enough seats before requesting a smaller plan.", 409);
    const old = pending(db, id);
    if (old) {
      if (old.seats === seats && old.organisation === organisation) return;
      fail("Cancel your pending request before changing your plan.", 409);
    }
    db.prepare(
      "INSERT INTO academy_requests(owner,organisation,seats,created) VALUES(?,?,?,?)",
    ).run(id, organisation, seats, Date.now());
  });
  post("cancel", (id) => {
    db.prepare("DELETE FROM academy_requests WHERE owner=?").run(id);
  });
  post("invite", (id) => {
    const school = asOwner(id);
    if (school.expires <= Date.now())
      fail("Renew your licence before inviting colleagues.", 403);
    if (school.used >= school.seats) fail("All seats are in use.", 409);
    const code = randomBytes(16).toString("hex");
    const expires = Math.min(school.expires, Date.now() + 7 * 86400000);
    db.prepare(
      "UPDATE academy_licences SET invitation=?, invite_expires=? WHERE owner=?",
    ).run(hash(code), expires, id);
    return { code, expires };
  });
  post("revoke", (id) => {
    asOwner(id);
    revoke(id);
  });
  post("preview", (id, body) => ({
    organisation: invitation(body.code).organisation,
  }));
  post("join", (id, body) => {
    const { owner } = invitation(body.code);
    const current = membership(db, id);
    if (current?.owner === owner) return;
    if (current) fail("This account already belongs to another Academy.", 409);
    if (pending(db, id))
      fail(
        "Cancel your own licence request before joining another Academy.",
        409,
      );
    const school = membership(db, owner);
    if (!school || school.used >= school.seats)
      fail("All seats are in use.", 409);
    db.prepare("INSERT INTO academy_seats(player,owner) VALUES(?,?)").run(
      id,
      owner,
    );
  });
  post("remove", (id, { id: player }) => {
    asOwner(id);
    if (!Number.isSafeInteger(player) || player === id)
      fail("Choose a member to remove.");
    const { changes } = db
      .prepare("DELETE FROM academy_seats WHERE owner=? AND player=?")
      .run(id, player);
    if (!changes) fail("Member not found.", 404);
    revoke(id);
  });
  post("leave", (id) => {
    const { changes } = db
      .prepare("DELETE FROM academy_seats WHERE player=? AND owner<>player")
      .run(id);
    if (!changes) fail("Only a staff member can leave an Academy.", 409);
  });
  // The simulation runs on the player's device. Keep only a voluntary,
  // self-reported summary, never the full career, employee records or avatar.
  post("report", (id, body) => {
    const access = academyAccess(db, id);
    if (
      !access.active ||
      body.owner !== access.owner ||
      (body.playerId !== undefined && body.playerId !== id)
    )
      fail("Check your Academy membership and try again.", 403);
    if (body.consent !== true)
      fail("Confirm sharing before sending this report.");
    const count = (n, max) => {
      if (!Number.isSafeInteger(n) || n < 0 || n > max)
        fail("Check the report figures.");
      return n;
    };
    if (!Number.isFinite(body.profit) || Math.abs(body.profit) > 1e12)
      fail("Check the reported profit.");
    const report = {
      show: text(body.show, 100, "the show name"),
      season: text(body.season, 50, "the season"),
      profit: Math.round(body.profit * 100) / 100,
      team: count(body.team, 100),
      exhibitors: count(body.exhibitors, 100),
      visits: count(body.visits, 1e9),
      sold: count(body.sold, 1e6),
      decisions: count(body.decisions, 1e6),
      shared: Date.now(),
    };
    db.prepare("UPDATE academy_seats SET report=? WHERE player=?").run(
      JSON.stringify(report),
      id,
    );
  });
  post("withdraw", (id) => {
    db.prepare("UPDATE academy_seats SET report=NULL WHERE player=?").run(id);
  });
}
