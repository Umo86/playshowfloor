import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { openDatabase } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";
import { score } from "../src/sunset/certificateArt.ts";

const origin = "https://showfloor.example";
const result = {
  name: "Eve <script>alert(1)</script>",
  show: 'Sound " & </title> Rain',
  season: "Spring 2027",
  profit: -1420.25,
  revenue: 150000,
  team: 71,
  exhibitors: 65,
  sold: 30,
  visits: 4500,
  registrations: 5200,
};
const body = { consent: true, result };

async function fixture(t, site = origin) {
  const dir = mkdtempSync(join(tmpdir(), "sf-certificate-test-"));
  const db = openDatabase(dir);
  const app = createApp({
    db,
    secure: false,
    billing: { env: { SITE_URL: site } },
  });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const base = "http://127.0.0.1:" + server.address().port;
  const cookie = (id) => "certificate-player-" + id;
  for (const id of [1, 2, 3]) {
    db.prepare(
      "INSERT INTO players(name,email,password,created) VALUES(?,?,?,?)",
    ).run(
      "Account " + id,
      "private" + id + "@example.invalid",
      "unused",
      Date.now(),
    );
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(
      createHash("sha256").update(cookie(id)).digest("hex"),
      id,
      Date.now() + 86400000,
    );
  }
  const api = async (id, payload, status = 200, remove = "") => {
    const response = await fetch(
      base + "/api/certificates" + (remove ? "/" + remove : ""),
      {
        method: remove ? "DELETE" : payload ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Show-Floor": "player",
          Cookie: "sf_session=" + cookie(id),
          Origin: base,
        },
        body: payload && JSON.stringify(payload),
      },
    );
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  };
  const get = (id, suffix = "") => fetch(base + "/certificate/" + id + suffix);
  return { db, api, get };
}

test("Publishing requires an HTTPS origin, a signed-in player and deliberate consent", async (t) => {
  for (const config of [
    "",
    "http://www.example.org",
    "https://127.0.0.1:5241",
    "https://credentials@bad.example",
    "https://showfloor.example/page",
  ]) {
    const { api } = await fixture(t, config);
    assert.deepEqual(await api(1), {
      canPublish: false,
      signedIn: true,
      links: [],
    });
    await api(1, body, 503);
  }
  const { api } = await fixture(t);
  assert.deepEqual(await api(0), {
    canPublish: true,
    signedIn: false,
    links: [],
  });
  await api(0, body, 401);
  await api(1, { result }, 400);
  await api(1, { ...body, playerId: 2 }, 403);
  for (const bad of [
    { visits: -1 },
    { team: 101 },
    { exhibitors: 0.5 },
    { sold: "40" },
    { name: "   " },
    { season: "not an edition" },
    { profit: 1e20 },
    { revenue: -1 },
  ]) {
    await api(1, { consent: true, result: { ...result, ...bad } }, 400);
  }
  assert.deepEqual((await api(1)).links, []);
});

test("Public link renders a 1600×840 Open Graph image, escapes player text and disappears on withdrawal", async (t) => {
  const { api, db, get } = await fixture(t, origin + "/");
  const published = await api(1, {
    ...body,
    result: { ...result, photo: "private-photo", score: 100 },
    owner: 2,
  });
  assert.match(published.id, /^[a-f0-9]{32}$/);
  assert.equal(published.url, origin + "/certificate/" + published.id);
  assert.equal(published.rank, "#1 of 1");
  assert.deepEqual((await api(1)).links, [published]);
  assert.equal(
    db
      .prepare("SELECT result FROM certificates")
      .get()
      .result.includes("private"),
    false,
  );
  const response = await get(published.id);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Cache-Control"), /no-store/);
  const html = await response.text();
  assert.ok(
    html.includes(
      'property="og:image" content="' + published.url + '/image.jpg"',
    ),
  );
  assert.ok(html.includes('property="og:url" content="' + published.url + '"'));
  assert.ok(html.includes("CEO score " + score(result) + "/100"));
  assert.match(html, /self-reported public/);
  assert.match(html, /href="\/play\/"/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>|private|session/);
  const image = await get(published.id, "/image.jpg");
  assert.equal(image.status, 200);
  const meta = await sharp(Buffer.from(await image.arrayBuffer())).metadata();
  assert.deepEqual([meta.format, meta.width, meta.height], ["jpeg", 1600, 840]);
  assert.deepEqual((await api(2)).links, []);
  await api(2, {}, 404, published.id);
  await api(0, {}, 401, published.id);
  await api(1, {}, 200, published.id);
  assert.equal((await get(published.id)).status, 404);
  assert.equal((await get(published.id, "/image.jpg")).status, 404);
  assert.deepEqual((await api(1)).links, []);
});

test("Public rankings are relative, tied scores share a place, duplicates and publication limits are enforced", async (t) => {
  const { api } = await fixture(t);
  const a = await api(1, body);
  assert.deepEqual(await api(1, body), a);
  const better = await api(2, {
    ...body,
    result: { ...result, profit: 100000 },
  });
  assert.equal(better.rank, "#1 of 2");
  const tie = await api(3, body);
  assert.equal(tie.rank, "#2 of 3");
  assert.equal((await api(1)).links[0].rank, "#2 of 3");
  await api(2, {}, 200, better.id);
  assert.equal((await api(1)).links[0].rank, "#1 of 2");
  for (let i = 0; i < 9; i++)
    await api(1, { ...body, result: { ...result, show: "Expo " + i } });
  assert.equal((await api(1, body)).id, a.id);
  await api(1, { ...body, result: { ...result, show: "Overflow" } }, 409);
  assert.equal((await api(1)).links.length, 10);
});
