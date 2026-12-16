import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { activate, requests, stop, academyAccess } from "../server/academy.mjs";
import { openDatabase } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "sf-academy-test-"));
  const db = openDatabase(dir);
  const server = createApp({ db, secure: false, billing: { env: {} } }).listen(
    0,
    "127.0.0.1",
  );
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const base = "http://127.0.0.1:" + server.address().port;
  const cookie = (id) => "academy-player-" + id;
  for (let id = 1; id <= 18; id++) {
    db.prepare(
      "INSERT INTO players(name,email,password,created) VALUES(?,?,?,?)",
    ).run(
      "Director " + id,
      "director" + id + "@example.invalid",
      "unused",
      Date.now(),
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      createHash("sha256").update(cookie(id)).digest("hex"),
      id,
      Date.now() + 86400000,
    );
  }
  async function send(id, path = "", body, status = 200) {
    const response = await fetch(
      base + "/api/academy" + (path ? "/" + path : ""),
      {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Show-Floor": "player",
          Cookie: "sf_session=" + cookie(id),
          Origin: base,
        },
        body: body && JSON.stringify(body),
      },
    );
    const result = await response.json();
    assert.equal(response.status, status, JSON.stringify({ id, path, result }));
    return result;
  }
  async function licence(owner, seats = 10, organisation = "Harbour Events") {
    await send(owner, "request", { organisation, seats });
    return activate(db, owner, "invoice-" + owner);
  }
  return { db, dir, send, licence };
}

test("An Academy quote is private, cancellable and cannot confer a paid seat", async (t) => {
  const { db, send } = await fixture(t);
  assert.deepEqual(await send(0, "access"), {
    owner: null,
    active: false,
    organisation: null,
    expires: null,
  });
  await send(0, "", undefined, 401);
  await send(0, "request", { organisation: "One", seats: 10 }, 401);
  await send(1, "activate", { paid: true }, 404);
  for (const seats of [-1, 7, 11, 99, 101, 99999, null, "10", true])
    await send(1, "request", { organisation: "One", seats }, 400);
  for (const organisation of [" ", "A".repeat(91), "One\nTwo"])
    await send(1, "request", { organisation, seats: 10 }, 400);
  for (const [seats, annualGBP] of [
    [10, 499],
    [50, 1499],
    [100, 2499],
    [0, "Enterprise quote"],
  ]) {
    const order = { organisation: "One", seats };
    await send(1, "request", { ...order, paid: true, owner: 2, price: 1 });
    await send(1, "request", order);
    await send(1, "request", { ...order, organisation: "Two" }, 409);
    const rows = requests(db);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].annualGBP, annualGBP);
    assert.equal(rows[0].owner, 1);
    assert.equal((await send(1)).request.seats, seats);
    assert.equal((await send(2)).request, null);
    assert.equal((await send(1, "access")).active, false);
    await send(1, "invite", {}, 403);
    await send(1, "cancel", {});
    assert.equal(requests(db).length, 0);
  }
  assert.throws(() => activate(db, 1, "cancelled-1"), /No pending/);
});

test("Paid invoice applies once. Renewal extends the term and replaces old invitations", async (t) => {
  const { db, send, licence } = await fixture(t);
  const before = Date.now();
  const start = await licence(1);
  assert.ok(start.expires >= before + 365 * 86400000);
  assert.ok(start.expires <= Date.now() + 366 * 86400000);
  assert.equal((await send(1)).request, null);
  assert.equal((await send(1)).school.used, 1);
  const { code } = await send(1, "invite", {});
  await send(2, "join", { code });
  await send(1, "request", { organisation: "Another name", seats: 50 }, 400);
  await send(1, "request", { organisation: "Harbour Events", seats: 50 });
  assert.throws(() => activate(db, 1, "INVOICE-1"), /already applied/);
  assert.throws(() => activate(db, 1, "invoice-2", 101), /standard plan/);
  assert.equal(requests(db).length, 1);
  assert.equal(academyAccess(db, 1).expires, start.expires);
  const renewed = activate(db, 1, "invoice-2");
  assert.ok(renewed.expires >= start.expires + 365 * 86400000);
  assert.equal(renewed.seats, 50);
  assert.equal((await send(2, "access")).expires, renewed.expires);
  await send(3, "join", { code }, 404);
  stop(db, 1);
  assert.equal((await send(2, "access")).active, false);
  await send(1, "invite", {}, 403);
  await send(2, "report", { owner: 1, consent: true }, 403);
  assert.equal((await send(1)).members.length, 2);
  await send(2, "leave", {});
  assert.equal((await send(2)).school, null);
});

test("Enterprise fulfilment requires explicit capacity and a verified invoice operator", async (t) => {
  const { db, dir, send } = await fixture(t);
  await send(3, "request", { organisation: "Events Group", seats: 0 });
  for (const seats of [100, 1001, undefined, 100.5])
    assert.throws(
      () => activate(db, 3, "ent-001", seats),
      /enterprise capacity/,
    );
  assert.throws(() => activate(db, 3, "", 150), /invoice reference/);
  const cli = (...args) =>
    execFileSync(process.execPath, ["server/reviewer.mjs", ...args], {
      env: { ...process.env, SHOWFLOOR_DATA: dir },
      encoding: "utf8",
      windowsHide: true,
    });
  assert.match(cli("academy-list"), /Events Group/);
  assert.match(cli("academy-activate", "3", "ENT-00001", "130"), /activated/);
  assert.equal((await send(3)).school.seats, 130);
  assert.equal(requests(db).length, 0);
  cli("academy-stop", "3");
  assert.equal((await send(3)).school.active, false);
});

test("Rotating, revoking and expiring codes invalidates old links. Only the owner can manage seats", async (t) => {
  const { db, send, licence } = await fixture(t);
  await licence(1);
  await licence(2, 10, "Ridge Exhibitions");
  const { code: first } = await send(1, "invite", {});
  const { code: second } = await send(1, "invite", {});
  await send(3, "join", { code: first }, 404);
  await send(3, "preview", { code: "not a code" }, 400);
  assert.deepEqual(await send(3, "preview", { code: second }), {
    organisation: "Harbour Events",
  });
  const record = db
    .prepare(
      "SELECT invitation,invite_expires FROM academy_licences WHERE owner=1",
    )
    .get();
  assert.notEqual(record.invitation, second);
  assert.ok(record.invite_expires <= Date.now() + 7 * 86400000);
  await send(1, "revoke", {});
  await send(3, "join", { code: second }, 404);
  const { code: third } = await send(1, "invite", {});
  db.prepare("UPDATE academy_licences SET invite_expires=? WHERE owner=1").run(
    Date.now() - 1,
  );
  await send(3, "join", { code: third }, 404);
  const { code } = await send(1, "invite", {});
  await send(2, "join", { code }, 409);
  await send(3, "request", { organisation: "Pine", seats: 10 });
  await send(3, "join", { code }, 409);
  await send(3, "cancel", {});
  await send(3, "join", { code });
  await send(3, "join", { code });
  assert.equal((await send(1)).school.used, 2);
  await send(3, "invite", {}, 403);
  await send(3, "revoke", {}, 403);
  await send(3, "remove", { id: 1 }, 403);
  await send(2, "remove", { id: 3 }, 404);
  await send(1, "remove", { id: 1 }, 400);
  await send(1, "leave", {}, 409);
  await send(1, "remove", { id: 3 });
  assert.equal((await send(3)).school, null);
  await send(3, "join", { code }, 404);
});

test("Concurrent joins never exceed the paid capacity including the owner's own seat", async (t) => {
  const { send, licence } = await fixture(t);
  await licence(1);
  const { code } = await send(1, "invite", {});
  await Promise.all(
    Array.from({ length: 9 }, (_, i) => send(i + 2, "join", { code })),
  );
  await send(11, "join", { code }, 409);
  await send(1, "invite", {}, 409);
  assert.equal((await send(1)).school.used, 10);
  await send(8, "leave", {});
  await send(11, "join", { code });
  assert.equal((await send(1)).school.used, 10);
});

test("Only voluntary, bounded summaries are visible to the right owner. Staff control withdrawal", async (t) => {
  const { send, licence } = await fixture(t);
  await licence(1);
  await licence(2, 10, "Ridge Exhibitions");
  const { code } = await send(1, "invite", {});
  await send(3, "join", { code });
  await send(4, "join", { code });
  const report = {
    owner: 1,
    show: "Wave Expo",
    season: "Spring 2027",
    profit: -2312.25,
    team: 82,
    exhibitors: 64,
    visits: 4021,
    sold: 17,
    decisions: 18,
    consent: true,
  };
  await send(3, "report", { ...report, consent: false }, 400);
  await send(3, "report", { ...report, owner: 2 }, 403);
  await send(3, "report", { ...report, playerId: 4 }, 403);
  await send(5, "report", report, 403);
  for (const malformed of [
    { team: 101 },
    { exhibitors: -1 },
    { sold: 1.1 },
    { profit: "1" },
    { visits: 1e20 },
    { decisions: -1 },
    { show: "" },
  ])
    await send(3, "report", { ...report, ...malformed }, 400);
  assert.equal((await send(1)).members.find((m) => m.id === 3).report, null);
  await send(3, "report", {
    ...report,
    player: 4,
    shared: 0,
    avatar: "private",
    items: ["private"],
  });
  const owner = await send(1);
  const row = owner.members.find((m) => m.id === 3);
  assert.ok(row.report.shared > 0);
  assert.equal(row.report.profit, -2312.25);
  assert.equal(row.report.show, "Wave Expo");
  assert.ok(!JSON.stringify(owner).includes("private"));
  assert.ok(!JSON.stringify(owner).includes("example.invalid"));
  assert.equal(owner.members.find((m) => m.id === 4).report, null);
  assert.deepEqual(
    (await send(4)).members.map((m) => m.id),
    [4],
  );
  assert.deepEqual(
    (await send(2)).members.map((m) => m.id),
    [2],
  );
  await send(3, "report", { ...report, profit: 12345 });
  assert.equal((await send(3)).members[0].report.profit, 12345);
  await send(3, "withdraw", {});
  assert.equal((await send(1)).members.find((m) => m.id === 3).report, null);
  await send(3, "report", report);
  await send(3, "leave", {});
  await send(3, "join", { code });
  assert.equal((await send(3)).members[0].report, null);
});

test("After expiry owners can release a seat without seeing a former learner's report", async (t) => {
  const { db, send, licence } = await fixture(t);
  await licence(1);
  const { code } = await send(1, "invite", {});
  await send(2, "join", { code });
  await send(2, "report", {
    owner: 1,
    consent: true,
    show: "Training",
    season: "Spring 2027",
    profit: -100,
    team: 61,
    exhibitors: 57,
    visits: 3400,
    sold: 6,
    decisions: 20,
  });
  stop(db, 1);
  assert.equal((await send(1)).members.find((m) => m.id === 2).report, null);
  assert.equal((await send(2)).members[0].report.profit, -100);
  await send(1, "remove", { id: 2 });
  assert.equal((await send(2)).school, null);
});
