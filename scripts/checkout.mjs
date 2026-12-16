// End-to-end store check. Checkout pages, redirect URLs, and signed events
// are local fixtures. This script never loads provider credentials from disk.
import { chromium } from "playwright-core";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import Stripe from "stripe";
import { openDatabase } from "../server/db.mjs";
import { createApp } from "../server/app.mjs";

const env = {
  PAYMENTS_ENABLED: "true",
  SITE_URL: "https://local-shop.invalid",
  STRIPE_SECRET_KEY: "sk_test_local",
  STRIPE_WEBHOOK_SECRET: "whsec_local",
};
const client = new Stripe(env.STRIPE_SECRET_KEY);
const orders = new Map();
client.checkout.sessions.create = async (options) => {
  const id = "cs_local_" + orders.size;
  orders.set(id, options);
  return { id, url: base + "/mock-stripe/" + id };
};
const dir = mkdtempSync(join(tmpdir(), "show-checkout-"));
const db = openDatabase(dir);
const server = createApp({
  db,
  secure: false,
  billing: { env, client },
}).listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;

async function receive(id, refund = false) {
  const options = orders.get(id);
  const object = refund
    ? { payment_intent: "pi_" + id, refunded: true }
    : {
        id,
        payment_intent: "pi_" + id,
        payment_status: "paid",
        mode: options.mode,
        client_reference_id: options.client_reference_id,
        currency: options.line_items[0].price_data.currency,
        amount_total: options.line_items[0].price_data.unit_amount,
      };
  const payload = JSON.stringify({
    type: refund ? "charge.refunded" : "checkout.session.completed",
    data: { object },
  });
  const signature = client.webhooks.generateTestHeaderString({
    payload,
    secret: env.STRIPE_WEBHOOK_SECRET,
  });
  const response = await fetch(base + "/api/payments/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Stripe-Signature": signature,
    },
    body: payload,
  });
  assert.equal(response.status, 200);
}

let browser;
const errors = [];
try {
  browser = await chromium.launch({ channel: "chrome" });
  for (const width of [1366, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 840 } });
    p.setDefaultTimeout(10000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (!url.pathname.startsWith("/mock-stripe/")) return route.continue();
      const order = orders.get(url.pathname.split("/").pop());
      assert.equal(order.success_url, env.SITE_URL + "/#account/paid");
      assert.equal(order.cancel_url, env.SITE_URL + "/#account/cancelled");
      return route.fulfill({
        contentType: "text/html",
        body: '<a href="/#account/paid">Complete checkout</a><a href="/#account/cancelled">Cancel checkout</a>',
      });
    });
    const click = async (role, name) =>
      p.getByRole(role, { name, exact: true }).click();
    await p.goto(base + "/#pro");
    await click("link", "Sign in for Pro");
    await p.locator("form").getByRole("link", { name: "Register" }).click();
    await p.getByLabel("Display name").fill("Alex Morgan");
    await p
      .getByLabel("Email address")
      .fill("shop-" + width + "@example.invalid");
    await p.getByLabel("Password").fill(randomBytes(20).toString("hex"));
    await click("button", "Register");
    await p.getByRole("button", { name: "Buy Pro · £14.99" }).waitFor();
    const start = async (sku, label, amount) => {
      await p.goto(base + "/#" + sku);
      const buy = p.getByRole("button", {
        name: "Buy " + label + " · £" + (amount / 100).toFixed(2),
        exact: true,
      });
      await buy.waitFor();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      await buy.click();
      await p.waitForURL(base + "/mock-stripe/*");
      const id = p.url().split("/").pop();
      const order = orders.get(id);
      const line = order.line_items[0].price_data;
      assert.equal(line.unit_amount, amount);
      assert.equal(line.currency, "gbp");
      return id;
    };
    const status = async () =>
      (await p.request.get(base + "/api/access")).json();
    const cancel = await start("pro", "Pro", 1499);
    await click("link", "Cancel checkout");
    await p.getByText(/Checkout cancelled/).waitFor();
    assert.equal((await status()).pro, false);
    assert.equal(
      db.prepare("SELECT paid FROM show_orders WHERE session=?").get(cancel)
        .paid,
      0,
    );
    const pro = await start("pro", "Pro", 1499);
    await click("link", "Complete checkout");
    await p.getByText(/Checking your payment/).waitFor();
    assert.equal((await status()).pro, false);
    await receive(pro);
    await p.getByText(/Payment confirmed. Pro is ready/).waitFor();
    assert.equal((await status()).photo, false);
    assert.equal(
      await p.locator(".passLinks a").first().getAttribute("href"),
      "/play/?careers",
    );
    const studio = await start("studio", "Studio", 699);
    await receive(studio);
    await click("link", "Complete checkout");
    await p.getByText(/Payment confirmed. Studio is ready/).waitFor();
    await p.goto(base + "/#plans");
    await p.getByRole("link", { name: "Pro unlocked" }).waitFor();
    await p.getByRole("link", { name: "Studio unlocked" }).waitFor();
    await receive(pro, true);
    await p.reload();
    await p.getByRole("button", { name: "Buy Pro · £14.99" }).waitFor();
    await p.getByRole("link", { name: "Studio unlocked" }).waitFor();
    assert.equal((await status()).pro, false);
    assert.equal((await status()).photo, true);
    await p.close();
    console.log(
      width,
      "Pro and Studio checkout, cancellation, signed payment, delayed access, restoration and separate refund OK",
    );
  }
  assert.deepEqual(errors, []);
} catch (error) {
  for (const context of browser?.contexts() ?? [])
    for (const tab of context.pages()) {
      console.log(
        tab.url(),
        (await tab.locator("body").innerText()).slice(0, 500),
      );
    }
  throw error;
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
  db.close();
  rmSync(dir, { recursive: true, force: true });
}
