import express from "express";
import Stripe from "stripe";
import sharp from "sharp";
import { randomBytes } from "node:crypto";

async function illustrate(bytes) {
  const { data, info } = await sharp(bytes)
    .resize(512, 438, { fit: "cover", position: "north" })
    .blur(1.45)
    .modulate({ saturation: 1.45 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  const light = (i) => 0.3 * data[i] + 0.6 * data[i + 1] + 0.1 * data[i + 2];
  for (let i = 0; i < data.length; i += 3) {
    const l = light(i),
      x = (i / 3) % info.width;
    const edge =
      Math.abs(l - light(x ? i - 3 : i)) +
      Math.abs(l - light(i >= info.width * 3 ? i - info.width * 3 : i));
    const ink = Math.max(0, Math.min(1, (edge - 9) / 22)),
      shadow = Math.max(0, 1 - l / 122);
    for (let k = 0; k < 3; k++) {
      const v =
        Math.round(data[i + k] / 24) * 24 +
        [18, -6, -9][k] +
        shadow * [14, 0, 52][k];
      out[i + k] = Math.min(
        255,
        Math.max(0, Math.round(v * (1 - ink) + [36, 12, 43][k] * ink)),
      );
    }
  }
  return (
    "data:image/jpeg;base64," +
    (
      await sharp(out, {
        raw: { width: info.width, height: info.height, channels: 3 },
      })
        .jpeg({ quality: 90 })
        .toBuffer()
    ).toString("base64")
  );
}
export function commerce({
  app,
  api,
  logged,
  small,
  db,
  fail,
  portrait,
  uploadLimit,
  env = process.env,
  client,
}) {
  const enabled = !!(
    env.PAYMENTS_ENABLED === "true" &&
    env.STRIPE_SECRET_KEY &&
    env.STRIPE_WEBHOOK_SECRET &&
    /^https:\/\/[^/?#]+\/?$/.test(env.SITE_URL)
  );
  const stripe = enabled ? (client ?? new Stripe(env.STRIPE_SECRET_KEY)) : null;
  const price = Number(env.SHOWFLOOR_PRO_PENCE || 1499);
  const proPence =
    Number.isSafeInteger(price) && price >= 50 && price < 1e8 ? price : 0;
  db.exec(`CREATE TABLE IF NOT EXISTS show_orders(session TEXT PRIMARY KEY,owner INTEGER REFERENCES players(id) ON DELETE CASCADE,product TEXT,amount INTEGER,intent TEXT UNIQUE,paid INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS show_refunds(intent TEXT PRIMARY KEY);`);
  const owned = db.prepare(
    "SELECT 1 FROM show_orders WHERE owner=? AND product=? AND paid=1 AND intent IS NOT NULL AND intent NOT IN (SELECT intent FROM show_refunds)",
  );
  const has = (req, key) => !!req.player && !!owned.get(req.player.id, key);
  api.get("/access", (req, res) =>
    res.json({
      photo: has(req, "photo"),
      pro: has(req, "pro"),
      checkout: enabled,
      proPence,
    }),
  );
  api.post("/checkout", logged, uploadLimit, small, async (req, res) => {
    const key = req.body?.product;
    const amount = key === "photo" ? 699 : key === "pro" ? proPence : 0;
    if (!stripe || !amount) fail("Checkout is unavailable.", 503);
    if (has(req, key)) fail("You already have this upgrade.", 409);
    const redirect = env.SITE_URL.replace(/\/$/, "") + "/#account";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      client_reference_id: String(req.player.id),
      line_items: [
        {
          price_data: {
            currency: "gbp",
            unit_amount: amount,
            product_data: {
              name:
                key === "photo"
                  ? "Show Floor Studio · photo styling"
                  : "Show Floor Pro · lifetime",
            },
          },
          quantity: 1,
        },
      ],
      success_url: redirect + "/paid",
      cancel_url: redirect + "/cancelled",
      integration_identifier:
        "show_floor_" +
        Array.from(randomBytes(8), (b) =>
          String.fromCharCode(97 + (b % 26)),
        ).join(""),
    });
    db.prepare(
      "INSERT INTO show_orders(session,owner,product,amount) VALUES(?,?,?,?)",
    ).run(session.id, req.player.id, key, amount);
    res.json({ url: session.url });
  });
  app.post(
    "/api/payments/webhook",
    express.raw({ type: "application/json" }),
    (req, res) => {
      if (!stripe) return res.sendStatus(503);
      let event;
      try {
        event = stripe.webhooks.constructEvent(
          req.body,
          req.get("stripe-signature"),
          env.STRIPE_WEBHOOK_SECRET,
        );
      } catch {
        return res.sendStatus(400);
      }
      const session = event.data.object;
      if (
        event.type === "charge.refunded" &&
        session.refunded &&
        typeof session.payment_intent === "string"
      ) {
        db.prepare("INSERT OR IGNORE INTO show_refunds(intent) VALUES(?)").run(
          session.payment_intent,
        );
      }
      if (
        [
          "checkout.session.completed",
          "checkout.session.async_payment_succeeded",
        ].includes(event.type) &&
        session.mode === "payment" &&
        session.payment_status === "paid" &&
        session.currency === "gbp" &&
        typeof session.payment_intent === "string"
      ) {
        db.prepare(
          "UPDATE show_orders SET paid=1,intent=? WHERE session=? AND owner=? AND amount=? AND paid=0",
        ).run(
          session.payment_intent,
          session.id,
          session.client_reference_id,
          session.amount_total,
        );
      }
      res.json({ received: true });
    },
  );
  api.post(
    "/style",
    logged,
    uploadLimit,
    express.json({ limit: "7mb" }),
    async (req, res) => {
      if (!has(req, "photo"))
        fail("Photo styling requires its own unlock.", 403);
      if (req.body?.consent !== true)
        fail("Please confirm permission to style this image.");
      const input = await portrait(req.body.image);
      res.json({ image: await illustrate(input) });
    },
  );
}
