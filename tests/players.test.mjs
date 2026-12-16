import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { createApp } from "../server/app.mjs";
import { openDatabase } from "../server/db.mjs";

async function start(t, billing) {
  const dir = mkdtempSync(join(tmpdir(), "sf-test-"));
  const db = openDatabase(dir);
  const app = createApp({ db, secure: false, billing });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((r) => server.close(r));
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const base = "http://127.0.0.1:" + server.address().port;
  const send = (path, opts = {}) =>
    fetch(base + "/api/" + path, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      headers: {
        "Content-Type": "application/json",
        "X-Show-Floor": "player",
        Cookie: opts.cookie ?? "",
        Origin: opts.origin ?? base,
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  return { db, send, base };
}
const player = {
  name: "Test lead",
  email: "director@example.invalid",
  password: "twelve words or more!",
};
const cookieOf = (res) => res.headers.get("set-cookie").split(";")[0];
const testPhoto = async () =>
  "data:image/jpeg;base64," +
  (
    await sharp({
      create: { width: 900, height: 810, channels: 3, background: "#ec5025" },
    })
      .withMetadata()
      .jpeg()
      .toBuffer()
  ).toString("base64");
test("Registration, session cookie, logout, sign-in and validation", async (t) => {
  const { send, db } = await start(t);
  assert.equal(
    (await send("register", { body: { ...player, password: "tiny" } })).status,
    400,
  );
  assert.equal(
    (
      await send("register", {
        body: player,
        origin: "https://example.invalid",
      })
    ).status,
    403,
  );
  const res = await send("register", { body: { ...player, reviewer: 1 } });
  const cookie = cookieOf(res);
  assert.match(res.headers.get("set-cookie"), /HttpOnly/);
  const data = await res.json();
  assert.equal(data.player.reviewer, 0);
  assert.equal(data.player.password, undefined);
  assert.notEqual(
    db.prepare("SELECT password FROM players").get().password,
    player.password,
  );
  assert.notEqual(
    db.prepare("SELECT token FROM sessions").get().token,
    cookie.split("=")[1],
  );
  assert.equal(
    (
      await send("register", {
        body: { ...player, email: player.email.toUpperCase() },
      })
    ).status,
    409,
  );
  assert.equal(
    (await (await send("session", { cookie })).json()).player.name,
    player.name,
  );
  await send("logout", { body: {}, cookie });
  assert.equal((await (await send("session", { cookie })).json()).player, null);
  assert.equal(
    (
      await send("login", {
        body: { ...player, password: "different password" },
      })
    ).status,
    401,
  );
  assert.equal((await send("login", { body: player })).status, 200);
});
test("Colleague consent, photo privacy, independent review, gameplay listing and withdrawal", async (t) => {
  const { send, db } = await start(t);
  const account = async (email) =>
    cookieOf(await send("register", { body: { ...player, email } }));
  const cookie = await account(player.email);
  const other = await account("crew@example.invalid");
  const body = {
    name: "Sample Friend",
    title: "Stage manager",
    skills: ["Scheduling", "Rigging"],
    department: 2,
    subject: "colleague",
    permission: true,
    avatar: 2,
    photo: await testPhoto(),
  };
  assert.equal((await send("characters", { body })).status, 401);
  assert.equal(
    (await send("characters", { cookie, body: { ...body, permission: false } }))
      .status,
    400,
  );
  assert.equal(
    (
      await send("characters", {
        cookie,
        body: { ...body, photo: "data:image/jpeg;base64,YWFh" },
      })
    ).status,
    400,
  );
  assert.equal(
    (await send("characters", { cookie, body: { ...body, skills: [] } }))
      .status,
    400,
  );
  const response = await send("characters", {
    cookie,
    body: { ...body, status: "approved" },
  });
  assert.equal(response.status, 201);
  const { id, status } = await response.json();
  assert.equal(status, "pending");
  const url = "characters/" + id;
  assert.equal((await send(url + "/photo", { cookie: other })).status, 404);
  const img = await send(url + "/photo", { cookie });
  const info = await sharp(Buffer.from(await img.arrayBuffer())).metadata();
  assert.equal(info.width, 640);
  assert.equal(info.exif, undefined);
  assert.equal(
    (await send(url, { cookie: other, method: "DELETE", body: {} })).status,
    404,
  );
  assert.deepEqual(
    await (await send("characters", { cookie: other })).json(),
    [],
  );
  assert.deepEqual(await (await send("roster", { cookie })).json(), []);
  assert.equal((await send("review", { cookie })).status, 403);
  const decision = { status: "approved" };
  db.prepare("UPDATE players SET reviewer=1").run();
  assert.equal(
    (await send("review/" + id, { cookie, body: decision })).status,
    404,
  );
  assert.equal(
    (await (await send("review", { cookie: other })).json()).length,
    1,
  );
  assert.equal(
    (await send("review/" + id, { cookie: other, body: decision })).status,
    200,
  );
  assert.equal((await send(url + "/photo", { cookie })).status, 404);
  assert.equal((await send("roster")).status, 401);
  const list = await (await send("roster", { cookie: other })).json();
  assert.deepEqual(Object.keys(list[0]).sort(), [
    "avatar",
    "department",
    "id",
    "name",
    "skills",
    "title",
  ]);
  assert.deepEqual(list[0].skills, body.skills);
  assert.equal((await send(url + "/face", { cookie: other })).status, 404);
  await send(url, { cookie, method: "DELETE", body: {} });
  assert.deepEqual(await (await send("roster", { cookie: other })).json(), []);
  const chosen = await (
    await send("characters", { cookie, body: { ...body, shareFace: true } })
  ).json();
  const face = "characters/" + chosen.id + "/face";
  assert.equal((await send(face, { cookie: other })).status, 404);
  await send("review/" + chosen.id, { cookie: other, body: decision });
  assert.equal((await send(face)).status, 401);
  const active = await (await send("roster", { cookie: other })).json();
  assert.equal(active[0].hasFace, true);
  const crop = await send(face, { cookie: other });
  assert.equal(crop.status, 200);
  const metadata = await sharp(
    Buffer.from(await crop.arrayBuffer()),
  ).metadata();
  assert.equal(metadata.width, 256);
  assert.equal(metadata.height, 256);
  assert.equal(metadata.exif, undefined);
  assert.equal(
    (await send("characters/" + chosen.id + "/photo", { cookie })).status,
    404,
  );
  await send("characters/" + chosen.id, { cookie, method: "DELETE", body: {} });
  assert.equal((await send(face, { cookie: other })).status, 404);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM character_faces").get().n,
    0,
  );
  const self = await (
    await send("characters", {
      cookie,
      body: { ...body, subject: "self", shareFace: true },
    })
  ).json();
  await send("review/" + self.id, {
    cookie: other,
    body: { status: "declined" },
  });
  assert.deepEqual(await (await send("roster", { cookie: other })).json(), []);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM character_faces").get().n,
    0,
  );
  assert.equal(
    (await send("characters/" + self.id + "/photo", { cookie })).status,
    404,
  );
});

test("Photo styling requires a separate paid receipt and consent. Signed events are idempotent and refunds remove access", async (t) => {
  const { default: Stripe } = await import("stripe");
  const env = {
    PAYMENTS_ENABLED: "true",
    STRIPE_SECRET_KEY: "sk_test_example",
    STRIPE_WEBHOOK_SECRET: "whsec_example",
    SITE_URL: "https://example.invalid",
  };
  const client = new Stripe(env.STRIPE_SECRET_KEY);
  client.checkout.sessions.create = async (options) => {
    assert.equal(options.line_items[0].price_data.unit_amount, 699);
    assert.equal(options.line_items[0].price_data.currency, "gbp");
    return { id: "cs_1", url: "https://example.invalid/checkout" };
  };
  const { db, send, base } = await start(t, { env, client });
  const cookie = cookieOf(await send("register", { body: player }));
  const get = async () => await (await send("access", { cookie })).json();
  db.exec("INSERT INTO show_orders VALUES('fixture',1,'pro',1400,'fixture',1)");
  assert.equal((await get()).pro, true);
  assert.equal((await get()).photo, false);
  assert.equal(
    (await send("style", { cookie, body: { consent: true } })).status,
    403,
  );
  assert.equal(
    (await send("checkout", { cookie, body: { product: "photo", amount: 1 } }))
      .status,
    200,
  );
  const webhook = async (type, object, valid = true) => {
    const payload = JSON.stringify({ type, data: { object } });
    const signature = client.webhooks.generateTestHeaderString({
      payload,
      secret: env.STRIPE_WEBHOOK_SECRET,
    });
    return fetch(base + "/api/payments/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": valid ? signature : "invalid",
      },
      body: payload,
    });
  };
  const paid = {
    id: "cs_1",
    mode: "payment",
    currency: "gbp",
    amount_total: 699,
    client_reference_id: "1",
    payment_intent: "pi_1",
    payment_status: "paid",
  };
  const evt = "checkout.session.completed";
  assert.equal((await webhook(evt, paid, false)).status, 400);
  await webhook(evt, { ...paid, amount_total: 10 });
  assert.equal((await get()).photo, false);
  for (let i = 0; i < 2; i++)
    assert.equal((await webhook(evt, paid)).status, 200);
  assert.equal((await get()).photo, true);
  const fixture = await sharp({
    create: { width: 180, height: 180, channels: 3, background: "#DE5566" },
  })
    .png()
    .toBuffer();
  const image = "data:image/png;base64," + fixture.toString("base64");
  assert.equal((await send("style", { cookie, body: { image } })).status, 400);
  const styled = await (
    await send("style", { cookie, body: { image, consent: true } })
  ).json();
  assert.match(styled.image, /^data:image\/jpeg;base64,/);
  await webhook("charge.refunded", { refunded: true, payment_intent: "pi_1" });
  await webhook(evt, paid);
  assert.equal((await get()).photo, false);
  assert.equal((await get()).pro, true);
});

test("Pro and Studio checkout use server prices, independent signed receipts and account ownership", async (t) => {
  const { default: Stripe } = await import("stripe");
  const env = {
    PAYMENTS_ENABLED: "true",
    SITE_URL: "https://shop.example.invalid/",
    STRIPE_SECRET_KEY: "sk_test_local",
    STRIPE_WEBHOOK_SECRET: "whsec_local",
  };
  const client = new Stripe(env.STRIPE_SECRET_KEY);
  const orders = [];
  client.checkout.sessions.create = async (options) => {
    const id = "cs_local_" + orders.length;
    orders.push(options);
    return { id, url: "https://checkout.example.invalid/" + id };
  };
  const { db, send, base } = await start(t, { env, client });
  const first = cookieOf(await send("register", { body: player }));
  const second = cookieOf(
    await send("register", {
      body: { ...player, email: "another@example.invalid" },
    }),
  );
  const access = async (cookie = first) =>
    (await send("access", { cookie })).json();
  const buy = async (product, cookie = first) =>
    send("checkout", { cookie, body: { product, amount: 1, owner: 2 } });
  const notify = async (object, type = "checkout.session.completed") => {
    const payload = JSON.stringify({ type, data: { object } });
    const signature = client.webhooks.generateTestHeaderString({
      payload,
      secret: env.STRIPE_WEBHOOK_SECRET,
    });
    const res = await fetch(base + "/api/payments/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Stripe-Signature": signature,
      },
      body: payload,
    });
    assert.equal(res.status, 200);
  };
  const initial = { photo: false, pro: false, checkout: true, proPence: 1499 };
  assert.deepEqual(await access(), initial);
  assert.equal((await buy("pro", "")).status, 401);
  assert.equal((await buy("invalid")).status, 503);
  assert.equal(orders.length, 0);
  for (const [index, sku, price, name] of [
    [0, "pro", 1499, "Show Floor Pro"],
    [1, "photo", 699, "Show Floor Studio"],
  ]) {
    const response = await buy(sku);
    assert.equal(response.status, 200);
    const id = "cs_local_" + index;
    assert.equal(
      (await response.json()).url,
      "https://checkout.example.invalid/" + id,
    );
    const options = orders[index];
    assert.equal(options.mode, "payment");
    assert.equal(
      options.success_url,
      "https://shop.example.invalid/#account/paid",
    );
    assert.equal(
      options.cancel_url,
      "https://shop.example.invalid/#account/cancelled",
    );
    assert.equal(options.client_reference_id, "1");
    assert.equal(options.line_items.length, 1);
    const line = options.line_items[0];
    assert.equal(line.quantity, 1);
    assert.equal(line.price_data.unit_amount, price);
    assert.equal(line.price_data.currency, "gbp");
    assert.ok(line.price_data.product_data.name.startsWith(name));
    const payment = {
      id,
      client_reference_id: "1",
      amount_total: price,
      payment_status: "paid",
      mode: "payment",
      currency: "gbp",
      payment_intent: "pi_local_" + index,
    };
    for (const mismatch of [
      { client_reference_id: "2" },
      { amount_total: price - 1 },
      { currency: "usd" },
      { payment_status: "unpaid" },
      { mode: "subscription" },
    ]) {
      await notify({ ...payment, ...mismatch });
      assert.equal((await access())[sku], false);
    }
    await notify(payment, "checkout.session.async_payment_succeeded");
    await notify(payment);
    assert.deepEqual(await access(), {
      ...initial,
      pro: true,
      photo: index === 1,
    });
    assert.deepEqual(await access(second), initial);
    assert.equal((await buy(sku)).status, 409);
  }
  assert.equal(
    db
      .prepare(
        "SELECT COUNT(*) AS total FROM show_orders WHERE owner=1 AND paid=1",
      )
      .get().total,
    2,
  );
  await notify(
    { refunded: true, payment_intent: "pi_local_0" },
    "charge.refunded",
  );
  assert.deepEqual(await access(), { ...initial, photo: true });
  assert.deepEqual(await access(second), initial);
  assert.equal((await buy("pro")).status, 200);
});
test("Without a payment configuration, the store shows prices and cannot place orders", async (t) => {
  const { send, db } = await start(t, { env: {} });
  const cookie = cookieOf(await send("register", { body: player }));
  const access = await (await send("access", { cookie })).json();
  assert.equal(access.checkout, false);
  assert.equal(access.proPence, 1499);
  for (const product of ["pro", "photo"])
    assert.equal(
      (await send("checkout", { cookie, body: { product } })).status,
      503,
    );
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM show_orders").get().n, 0);
});
