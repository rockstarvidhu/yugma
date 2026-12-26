import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const project = fileURLToPath(new URL("../", import.meta.url));
const evidence = resolve(
  project,
  process.env.PUBLISH_EVIDENCE_DIR ?? "artifacts/day-06",
);
const recordWalkthrough = process.argv.includes("--walkthrough");
const moduleUrl = (path, entry) => pathToFileURL(resolve(path, entry)).href;
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE
    ? moduleUrl(process.env.PLAYWRIGHT_MODULE, "index.mjs")
    : "playwright"
);
const { PGlite } = await import(
  process.env.PGLITE_MODULE
    ? moduleUrl(process.env.PGLITE_MODULE, "dist/index.js")
    : "@electric-sql/pglite"
);
const db = new PGlite();
const checks = [];
const pass = (description) => {
  checks.push(description);
  console.log("PASS " + description);
};
const serviceKey = "sb_secret_local-publish-check";
const publishableKey = "sb_publishable_local-publish-check";
const webhookSecret = randomUUID();
const users = new Map();
const authCodes = new Map();
const authLinks = new Map();
const recoveryEmail = "day06-recovery@example.test";
let recoveryUser;
let recoveryPassword;
const objects = new Map();
const providerOrders = new Map();
const providerPayments = new Map();
const checkoutSecret = "fixture-checkout-secret";
let failProviderReads = false;
let base;
let app;
let browser;
let walkthroughPage;
let walkthroughVideo;

const rpc = {
  create_started_draft: ["p_owner_id", "p_registry_key", "p_data", "p_start"],
  create_private_draft: ["p_owner_id", "p_registry_key", "p_data"],
  save_private_draft: [
    "p_owner_id",
    "p_draft_id",
    "p_expected_version",
    "p_data",
  ],
  reserve_draft_media: ["p_owner", "p_draft", "p_id", "p_type", "p_size"],
  register_draft_media: [
    "p_owner",
    "p_draft",
    "p_id",
    "p_width",
    "p_height",
    "p_size",
  ],
  expired_draft_media: ["p_owner", "p_draft"],
  reserve_razorpay_order: ["p_owner_id", "p_invitation_id", "p_mode"],
  claim_razorpay_test_reconciliation: ["p_owner_id", "p_id"],
  authorize_razorpay_test_checkout: [
    "p_owner_id",
    "p_id",
    "p_expected_payment_id",
  ],
  reconcile_razorpay_test_attempts: [
    "p_owner_id",
    "p_order_id",
    "p_attempts",
    "p_checked_at",
  ],
  record_razorpay_test_payment: [
    "p_order_id",
    "p_payment_id",
    "p_amount",
    "p_currency",
    "p_status",
    "p_owner_id",
    "p_event_id",
    "p_request_sha256",
    "p_checked_at",
  ],
  publish_checkout_invitation: [
    "p_owner",
    "p_id",
    "p_version",
    "p_title",
    "p_slug",
    "p_mode",
  ],
  get_checkout_guest_content: ["p_slug", "p_mode"],
  checkout_rsvp_is_open: ["p_slug", "p_mode"],
  record_checkout_rsvp: [
    "p_slug",
    "p_request",
    "p_name",
    "p_guests",
    "p_message",
    "p_mode",
  ],
  get_checkout_publication: ["p_slug", "p_mode"],
  list_checkout_publications: ["p_owner", "p_mode", "p_id"],
  get_published_invitation: ["p_slug"],
};
const scalarRpc = new Set([
  "record_checkout_rsvp",
  "checkout_rsvp_is_open",
  "reserve_draft_media",
  "register_draft_media",
  "record_razorpay_test_payment",
  "claim_razorpay_test_reconciliation",
  "authorize_razorpay_test_checkout",
  "reconcile_razorpay_test_attempts",
  "publish_checkout_invitation",
]);

async function bytes(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function authSession(user) {
  const token = [
    Buffer.from(JSON.stringify({ alg: "HS256" })),
    Buffer.from(
      JSON.stringify({
        sub: user.id,
        exp: Math.floor(Date.now() / 1000) + 3600,
        role: user.role,
        session_id: randomUUID(),
      }),
    ),
    Buffer.from(randomUUID()),
  ]
    .map((value) => value.toString("base64url"))
    .join(".");
  users.set(token, user);
  return {
    access_token: token,
    token_type: "bearer",
    expires_in: 3600,
    refresh_token: randomUUID(),
    user,
  };
}

function issueAuthCode(url, challenge, user) {
  const callback = new URL(url.searchParams.get("redirect_to"));
  assert.equal(callback.origin, base);
  const code = randomUUID();
  authCodes.set(code, { challenge, user });
  callback.searchParams.set("code", code);
  authLinks.set(callback.pathname, callback.href);
}

const transport = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const service = req.headers.apikey === serviceKey;
  const user = users.get(req.headers.authorization?.split(" ")[1]);
  const eq = (name) => {
    const value = url.searchParams.get(name);
    return value?.startsWith("eq.") ? value.slice(3) : null;
  };
  const send = (status, value) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify(value, (key, v) =>
        key === "started_on" && typeof v === "string" ? v.slice(0, 10) : v,
      ),
    );
  };
  async function query(sql, params) {
    return (await db.query(sql, params)).rows;
  }
  try {
    if (url.pathname.startsWith("/v1/")) {
      const basic = Buffer.from(
        "rzp_test_Day06Fixture:" + checkoutSecret,
      ).toString("base64");
      assert.equal(req.headers.authorization, "Basic " + basic);
      if (url.pathname === "/v1/orders" && req.method === "POST") {
        const order = JSON.parse(await bytes(req));
        assert.deepEqual(
          {
            amount: order.amount,
            currency: order.currency,
            partial: order.partial_payment,
          },
          {
            amount: process.argv.includes("--legacy") ? 89900 : 169900,
            currency: "INR",
            partial: false,
          },
        );
        assert.match(order.receipt, /^test_[0-9a-f]{32}$/);
        const id = "order_Day06Fixture" + (providerOrders.size + 1);
        const created = {
          id,
          receipt: order.receipt,
          amount: order.amount,
          currency: order.currency,
        };
        providerOrders.set(id, created);
        return send(200, created);
      }
      if (url.pathname === "/v1/orders") {
        return send(200, {
          items: [...providerOrders.values()].filter(
            (order) => order.receipt === url.searchParams.get("receipt"),
          ),
        });
      }
      if (failProviderReads) return send(503, {});
      const payment = url.pathname.match(/^\/v1\/payments\/([A-Za-z0-9_]+)$/);
      if (payment) {
        return providerPayments.has(payment[1])
          ? send(200, providerPayments.get(payment[1]))
          : send(404, {});
      }
      const order = url.pathname.match(
        /^\/v1\/orders\/([A-Za-z0-9_]+)\/payments$/,
      );
      if (order) {
        return send(200, {
          items: [...providerPayments.values()].filter(
            (payment) => payment.order_id === order[1],
          ),
        });
      }
      return send(404, {});
    }
    if (url.pathname.startsWith("/storage/v1/object/")) {
      assert(service);
      const prefix =
        req.method === "POST"
          ? "/storage/v1/object/test-media/"
          : "/storage/v1/object/authenticated/test-media/";
      assert(url.pathname.startsWith(prefix + "draft-media/"));
      const key = url.pathname.slice(prefix.length);
      if (req.method === "POST") {
        assert.equal(req.headers["x-upsert"], "false");
        if (objects.has(key)) return send(409, { code: "KeyAlreadyExists" });
        objects.set(key, {
          body: await bytes(req),
          type: req.headers["content-type"],
        });
        return res.writeHead(200).end();
      }
      assert.equal(req.method, "GET");
      const photo = objects.get(key);
      if (!photo) return res.writeHead(404).end();
      return res
        .writeHead(200, {
          "Content-Type": photo.type,
          "Content-Length": photo.body.length,
        })
        .end(photo.body);
    }
    if (
      url.pathname === "/auth/v1/signup" &&
      req.headers.apikey === publishableKey
    ) {
      const { email, password, code_challenge } = JSON.parse(await bytes(req));
      const user = {
        id: randomUUID(),
        email,
        role: "authenticated",
        aud: "authenticated",
        is_anonymous: false,
      };
      await db.query("insert into auth.users (id) values ($1)", [user.id]);
      if (email === recoveryEmail) {
        recoveryUser = user;
        recoveryPassword = password;
        issueAuthCode(url, code_challenge, user);
        return send(200, user);
      }
      return send(200, authSession(user));
    }
    if (url.pathname === "/auth/v1/recover") {
      const { email, code_challenge } = JSON.parse(await bytes(req));
      if (email === recoveryEmail && recoveryUser)
        issueAuthCode(url, code_challenge, recoveryUser);
      return send(200, {});
    }
    if (url.pathname === "/auth/v1/token") {
      const input = JSON.parse(await bytes(req));
      if (url.searchParams.get("grant_type") === "pkce") {
        const code = authCodes.get(input.auth_code);
        const challenge = createHash("sha256")
          .update(input.code_verifier ?? "")
          .digest("base64url");
        if (code && challenge === code.challenge) {
          authCodes.delete(input.auth_code);
          return send(200, authSession(code.user));
        }
      } else if (
        input.email === recoveryEmail &&
        input.password === recoveryPassword
      ) {
        return send(200, authSession(recoveryUser));
      }
      return send(400, { message: "Invalid credentials" });
    }
    if (
      url.pathname === "/auth/v1/user" &&
      req.method === "PUT" &&
      user === recoveryUser
    ) {
      const { password } = JSON.parse(await bytes(req));
      recoveryPassword = password;
      return send(200, user);
    }
    if (url.pathname === "/auth/v1/user")
      return user ? send(200, user) : send(401, {});
    if (
      url.pathname === "/rest/v1/templates" &&
      req.headers.apikey === publishableKey &&
      url.searchParams.get("select") === "registry_key,price_in_paise"
    )
      return send(
        200,
        (
          await db.query(
            "select registry_key,price_in_paise from public.templates where status='active' and draft_eligible and currency='INR' and price_in_paise>=100",
          )
        ).rows,
      );
    if (
      url.pathname === "/rest/v1/templates" &&
      req.headers.apikey === publishableKey &&
      url.searchParams.get("select") === "registry_key" &&
      eq("draft_eligible") === "true"
    )
      return send(
        200,
        (
          await db.query(
            "select registry_key from public.templates where draft_eligible",
          )
        ).rows,
      );
    if (url.pathname === "/rest/v1/templates" && user)
      return send(
        200,
        await query(
          "select id,draft_eligible from public.templates where registry_key=$1",
          [eq("registry_key")],
        ),
      );
    if (url.pathname === "/rest/v1/rpc/account_cart_count" && user) {
      const input = JSON.parse(await bytes(req));
      await query("select set_config('request.jwt.claim.sub',$1,false)", [
        user.id,
      ]);
      return send(
        200,
        (
          await query("select public.account_cart_count($1,$2,$3) as n", [
            input.p_mode,
            input.p_open,
            input.p_templates,
          ])
        )[0].n,
      );
    }
    if (url.pathname === "/rest/v1/template_favourites" && user) {
      if (req.method === "POST") {
        const row = JSON.parse(await bytes(req));
        assert.equal(row.owner_id, user.id);
        await query(
          "insert into public.template_favourites(owner_id,template_key) values ($1,$2) on conflict do nothing",
          [user.id, row.template_key],
        );
        return send(201, []);
      }
      assert.equal(eq("owner_id"), user.id);
      if (req.method === "DELETE") {
        await query(
          "delete from public.template_favourites where owner_id=$1 and template_key=$2",
          [user.id, eq("template_key")],
        );
        return send(200, []);
      }
      return send(
        200,
        await query(
          "select template_key from public.template_favourites where owner_id=$1",
          [user.id],
        ),
      );
    }
    if (["/rest/v1/invitation_cart_dismissals"].includes(url.pathname) && user)
      return send(200, []);
    if (url.pathname === "/rest/v1/invitation_test_rsvps" && user) {
      assert.equal(eq("owner_id"), user.id);
      return send(
        200,
        await query(
          "select guest_name,guest_count,message,created_at from public.invitation_test_rsvps where owner_id=$1 and invitation_id=$2 order by created_at desc",
          [user.id, eq("invitation_id")],
        ),
      );
    }
    if (url.pathname === "/rest/v1/invitations" && user)
      return send(
        200,
        await query(
          `select i.*, to_jsonb(t) as template from public.invitations i join public.templates t on t.id=i.template_id
          where i.owner_id=$1 and ($2::uuid is null or i.id=$2) and i.status=$3 and ($4::uuid is null or i.template_id=$4) order by i.updated_at desc,i.id limit $5`,
          [
            user.id,
            eq("id"),
            eq("status"),
            eq("template_id"),
            Number(url.searchParams.get("limit") || 100),
          ],
        ),
      );
    if (url.pathname === "/rest/v1/orders" && service) {
      if (req.method === "PATCH") {
        const updates = JSON.parse(await bytes(req));
        return send(
          200,
          await query(
            "update public.orders set gateway_order_id=$4,status=$5,reservation_token=null,reservation_expires_at=null where id=$1 and owner_id=$2 and reservation_token=$3 and status='test_reserving' and payment_mode=$6 returning *",
            [
              eq("id"),
              eq("owner_id"),
              eq("reservation_token"),
              updates.gateway_order_id,
              updates.status,
              eq("payment_mode"),
            ],
          ),
        );
      }
      return send(
        200,
        await query(
          "select * from public.orders where ($1::uuid is null or owner_id=$1) and (invitation_id=$2 or gateway_order_id=$3) and payment_mode=$4 and status in ('test_created','test_failed','test_processing','test_verified')",
          [
            eq("owner_id"),
            eq("invitation_id"),
            eq("gateway_order_id"),
            eq("payment_mode"),
          ],
        ),
      );
    }
    if (url.pathname === "/rest/v1/payment_events" && service) {
      const filter = url.searchParams.get("or");
      const match = filter?.match(
        /^\(gateway_event_id\.eq\.([a-f0-9-]+),request_sha256\.eq\.([a-f0-9]{64})\)$/,
      );
      assert(match);
      return send(
        200,
        await query(
          "select outcome from public.payment_events where (gateway_event_id=$1 or request_sha256=$2) and processed_at is not null limit 2",
          [match[1], match[2]],
        ),
      );
    }
    if (url.pathname === "/rest/v1/draft_media_uploads" && service)
      return send(
        200,
        await query(
          "select * from public.draft_media_uploads where id=$1 and invitation_id=$2 and owner_id=$3",
          [eq("id"), eq("invitation_id"), eq("owner_id")],
        ),
      );
    if (url.pathname === "/rest/v1/assets" && user)
      return send(
        200,
        await query(
          "select * from public.assets where id=$1 and invitation_id=$2 and owner_id=$3 and object_key=$4 and media_type=$5",
          [
            eq("id"),
            eq("invitation_id"),
            user.id,
            eq("object_key"),
            eq("media_type"),
          ],
        ),
      );
    const name = url.pathname.split("/").at(-1);
    if (
      url.pathname.startsWith("/rest/v1/rpc/") &&
      Object.hasOwn(rpc, name) &&
      (service || name === "get_published_invitation")
    ) {
      const input = JSON.parse(await bytes(req));
      const args = rpc[name].map((key) =>
        key === "p_attempts"
          ? JSON.stringify(input[key])
          : (input[key] ?? null),
      );
      const call = `public.${name}(${args.map((_, index) => "$" + (index + 1)).join(",")})`;
      const scalar = scalarRpc.has(name);
      const rows = await query(
        scalar ? `select ${call} as value` : `select * from ${call}`,
        args,
      );
      return send(200, scalar ? rows[0].value : rows);
    }
    console.error("Unexpected fixture request", req.method, url.pathname);
    return send(404, {});
  } catch (error) {
    console.error("Fixture request failed", url.pathname, error.message);
    return send(500, {});
  }
});

function webhook(order, status, signatureValid = true, eventId = randomUUID()) {
  return sendWebhook(
    {
      event: "payment." + status,
      payload: {
        payment: {
          entity: {
            id: "pay_Day06Fixture",
            order_id: order,
            amount: 89900,
            currency: "INR",
            status,
          },
        },
      },
    },
    signatureValid,
    eventId,
  );
}

function sendWebhook(payload, signatureValid = true, eventId = randomUUID()) {
  const raw = JSON.stringify(payload);
  return fetch(base + "/api/webhooks/razorpay", {
    method: "POST",
    body: raw,
    headers: {
      "Content-Type": "application/json",
      "X-Razorpay-Event-Id": eventId,
      "X-Razorpay-Signature": createHmac("sha256", webhookSecret)
        .update(signatureValid ? raw : raw + " ")
        .digest("hex"),
    },
  });
}

function paymentConfirmation(payment) {
  return {
    razorpay_order_id: payment.order_id,
    razorpay_payment_id: payment.id,
    razorpay_signature: createHmac("sha256", checkoutSecret)
      .update(payment.order_id + "|" + payment.id)
      .digest("hex"),
  };
}

async function verifyAttemptIsolation(page, guest, source, body) {
  const scenarios = [
    ["full", "refund-first"],
    ["full", "capture-first"],
    ["partial", "refund-first"],
    ["partial", "capture-first"],
    ["dispute", "refund-first"],
    ["dispute", "capture-first"],
    ["full", "concurrent"],
    ["partial", "owner-reconciliation"],
  ];
  const existingProviderOrders = providerOrders.size;
  for (const [index, [financial, sequence]] of scenarios.entries()) {
    const invitation = randomUUID();
    const order = "order_Isolation" + index;
    const slug = "attempt-isolation-" + index;
    await db.query(
      "insert into public.invitations (id,owner_id,template_id,data) select $1,owner_id,template_id,data - 'coverImage' from public.invitations where id=$2",
      [invitation, source],
    );
    await db.query(
      "insert into public.orders (invitation_id,owner_id,template_id,amount_paise,gateway_order_id,status) select id,owner_id,template_id,89900,$2,'test_created' from public.invitations where id=$1",
      [invitation, order],
    );
    const funding = {
      id: "pay_FundingIsolation" + index,
      order_id: order,
      amount: 89900,
      currency: "INR",
      status: "captured",
      captured: true,
      amount_refunded: 0,
      refund_status: null,
    };
    const earlier = {
      ...funding,
      id: "pay_EarlierIsolation" + index,
      status:
        financial === "full"
          ? "refunded"
          : financial === "partial"
            ? "captured"
            : "authorized",
      captured: financial === "partial",
      amount_refunded:
        financial === "full" ? 89900 : financial === "partial" ? 150 : 0,
      refund_status: financial === "dispute" ? null : financial,
    };
    providerPayments.set(earlier.id, earlier);
    providerPayments.set(funding.id, funding);
    const event =
      financial === "dispute"
        ? {
            event: "payment.dispute.created",
            payload: {
              payment: { entity: earlier },
              dispute: {
                entity: {
                  id: "disp_Isolation" + index,
                  payment_id: earlier.id,
                },
              },
            },
          }
        : {
            event: "refund.processed",
            payload: {
              payment: { entity: earlier },
              refund: {
                entity: {
                  id: "rfnd_Isolation" + index,
                  payment_id: earlier.id,
                  status: "processed",
                },
              },
            },
          };
    const eventId = randomUUID();
    const hold = async () =>
      assert.equal((await sendWebhook(event, true, eventId)).status, 204);
    const capture = async () =>
      assert.equal(
        (
          await sendWebhook({
            event: "payment.captured",
            payload: { payment: { entity: funding } },
          })
        ).status,
        204,
      );
    const callback = async () =>
      assert.deepEqual(
        await post(page, "/api/verify-payment", paymentConfirmation(funding)),
        { status: 200, data: { success: true } },
      );
    if (sequence === "capture-first") {
      await callback();
      await hold();
      await capture();
    } else if (sequence === "concurrent") {
      await Promise.all([hold(), callback()]);
      await capture();
    } else {
      await hold();
      if (sequence === "owner-reconciliation") {
        const status = await page.evaluate(
          async (url) => (await fetch(url)).json(),
          "/api/checkout/" + invitation,
        );
        assert.deepEqual(status, { state: "verified" });
      } else await capture();
      await callback();
    }
    await hold();
    assert.equal(
      (
        await sendWebhook({
          event: "payment.failed",
          payload: { payment: { entity: { ...earlier, status: "failed" } } },
        })
      ).status,
      204,
    );
    const result = await post(page, "/api/publish/" + invitation, {
      ...body,
      expectedVersion: 1,
      slug,
    });
    assert.deepEqual(result, { status: 200, data: { slug } });
    const guestResponse = await guest.request.get(base + "/i/" + slug);
    assert.equal(guestResponse.status(), 200);
    const html = await guestResponse.text();
    assert(html.includes("Tara") && !html.includes("YUGMA DEMO"));
  }
  assert.equal(providerOrders.size, existingProviderOrders);
  pass(
    "Eight checkout and publication scenarios isolated full refunds, partial refunds and disputes across both delivery orders, duplicates, delayed events, concurrent delivery and owner reconciliation.",
  );
}

async function verifyPaymentModes(source) {
  for (const mode of ["test", "live"]) {
    const otherMode = mode === "live" ? "test" : "live";
    const invitation = randomUUID();
    const order = "order_Mode" + mode;
    const payment = "pay_Mode" + mode;
    const slug = "payment-mode-" + mode;
    const {
      rows: [draft],
    } = await db.query(
      "insert into public.invitations (id,owner_id,template_id,data) select $1,owner_id,template_id,data - 'coverImage' from public.invitations where id=$2 returning owner_id,version",
      [invitation, source],
    );
    const {
      rows: [reservation],
    } = await db.query(
      "select * from public.reserve_razorpay_order($1,$2,$3)",
      [draft.owner_id, invitation, mode],
    );
    assert.equal(reservation.amount_paise, 89900);
    assert.deepEqual(
      (
        await db.query("select payment_mode from public.orders where id=$1", [
          reservation.id,
        ])
      ).rows,
      [{ payment_mode: mode }],
    );
    await db.query(
      "update public.orders set reservation_expires_at=now()-interval '1 minute' where id=$1",
      [reservation.id],
    );
    assert.equal(
      (
        await db.query(
          "select * from public.reserve_razorpay_order($1,$2,$3)",
          [draft.owner_id, invitation, otherMode],
        )
      ).rows.length,
      0,
    );
    await assert.rejects(
      db.query("update public.orders set payment_mode=$2 where id=$1", [
        reservation.id,
        otherMode,
      ]),
      /Payment mode is immutable/,
    );
    await db.query(
      "update public.orders set gateway_order_id=$2,status='test_created',reservation_token=null,reservation_expires_at=null where id=$1",
      [reservation.id, order],
    );
    const capture = await db.query(
      "select public.record_razorpay_test_payment($1,$2,89900,'INR','captured',$3,null,null,null) as state",
      [order, payment, draft.owner_id],
    );
    assert.equal(capture.rows[0].state, "verified");
    const publication = (selectedMode) =>
      db.query(
        "select public.publish_checkout_invitation($1,$2,$3,'Mode fixture',$4,$5) as state",
        [draft.owner_id, invitation, draft.version, slug, selectedMode],
      );
    assert.equal((await publication(otherMode)).rows[0].state, "unpaid");
    assert.equal((await publication(mode)).rows[0].state, "published");
    assert.equal(
      (
        await db.query("select * from public.get_checkout_publication($1,$2)", [
          slug,
          otherMode,
        ])
      ).rows.length,
      0,
    );
    assert.equal(
      (
        await db.query("select * from public.get_checkout_publication($1,$2)", [
          slug,
          mode,
        ])
      ).rows.length,
      1,
    );
    assert.equal(
      (
        await db.query(
          "select * from public.list_checkout_publications($1,$2,$3)",
          [draft.owner_id, otherMode, invitation],
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (
        await db.query(
          "select * from public.list_checkout_publications($1,$2,$3)",
          [draft.owner_id, mode, invitation],
        )
      ).rows.length,
      1,
    );
  }
  pass(
    "Test and live reservations, captures, owner publications and guest links stay confined to their payment mode.",
  );
}

const listen = (server) =>
  new Promise((done) => server.listen(0, "127.0.0.1", done));
const close = (server) => new Promise((done) => server.close(done));
async function shot(page, name) {
  const original = page.viewportSize();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator(".heirloom-cover__image")
    .first()
    .evaluateAll(async (nodes) => {
      await Promise.all(nodes.map((img) => img.decode().catch(() => {})));
    });
  await page.screenshot({
    path: resolve(evidence, name + ".png"),
    animations: "disabled",
  });
  if (page === walkthroughPage) {
    await delay(16000);
  } else if (original) {
    const alternate =
      original.width === 390
        ? { width: 1440, height: 900 }
        : { width: 390, height: 844 };
    await page.setViewportSize(alternate);
    await page.screenshot({
      path: resolve(evidence, name + "-" + alternate.width + ".png"),
      animations: "disabled",
    });
    await page.setViewportSize(original);
  }
}
const role = (page, name, text) =>
  page.getByRole(name, { name: text, exact: true });
const post = (page, path, data) =>
  page.evaluate(
    async ({ path, data }) => {
      const result = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return { status: result.status, data: await result.json() };
    },
    { path, data },
  );

async function signUp(page, localPart) {
  await role(page, "link", "Create an account").click();
  await role(page, "heading", "Create your YUGMA account").waitFor();
  await page.getByLabel("Email address").fill(localPart + "@example.test");
  await page.getByLabel("Password").fill("day-06-browser-fixture");
  await role(page, "button", "Create account").click();
  await page
    .waitForURL("**/studio", { timeout: 12000 })
    .catch(async (error) => {
      const note = await page
        .locator("main")
        .innerText()
        .catch(() => "");
      await shot(page, "signup-error");
      throw new Error(
        `Registration did not reach Studio (${page.url()}). ${note}`,
        { cause: error },
      );
    });
}

async function phones(page, rows) {
  const errors = [];
  const failures = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 100)));
  for (const { registry_key: key } of rows) {
    try {
      await page.goto(base + "/create/" + key);
      await page.waitForURL(/\/studio\/[a-f0-9-]+$/, { timeout: 7000 });
      const url = page.url();
      await page
        .locator(".studio-live iframe")
        .first()
        .waitFor({ timeout: 4500 });
      const measure = async () =>
        page
          .locator(".studio-live iframe")
          .first()
          .evaluate((f) => {
            const d = f.contentDocument,
              v = d.querySelector(".guest-device-content");
            const inner = v?.querySelector(":scope > iframe")?.contentDocument;
            const elements = [
              ...(v?.querySelectorAll("*") ?? []),
              ...(inner?.querySelectorAll("*") ?? []),
              v,
            ].filter(Boolean);
            return Math.max(0, ...elements.map((el) => el.scrollTop || 0));
          });
      const go = async (i) => {
        await page.locator(".ux-editor-sections button").nth(i).click();
        await page.waitForTimeout(420);
        return measure();
      };
      await page.waitForTimeout(360);
      const stage = () =>
        page
          .frameLocator(".studio-live iframe")
          .first()
          .locator(".lb")
          .getAttribute("data-stage");
      let before = await measure(),
        down = await go(2);
      if (key === "baptism") assert.equal(await stage(), "page");
      let up = await go(0);
      if (key === "baptism") assert.equal(await stage(), "closed");
      else
        assert(down > up && up === 0, "must scroll to celebrations and back");
      assert.equal(errors.length, 0);
      console.log("PHONE", key, before, down, up, errors.splice(0));
      if (key === "scribbled-with-love" || key === "all-of-us") {
        await page.screenshot({ path: resolve(evidence, key + ".png") });
        await page.getByRole("button", { name: "Account menu" }).click();
        assert(
          await page.locator(".ux-account-popover").evaluate((el) => {
            const r = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(r.left + r.width / 2, r.bottom - 10),
            );
          }),
        );
        await page.goto(base + "/create/" + key);
        await page.waitForURL(url, { timeout: 4000 });
        pass(key + " resumes same draft and menu stays above preview");
      }
    } catch (e) {
      failures.push(key);
      console.log(
        "PHONE ERROR",
        key,
        String(e).slice(0, 110),
        errors.splice(0),
        (await page.locator("body").innerText()).slice(0, 96),
      );
    }
  }
  assert.deepEqual(failures, []);
}
async function verifyLaunch() {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    await page.route("https://checkout.razorpay.com/**", (r) => r.abort());
    await page.goto(base + "/templates");
    const links = await page
      .locator('a[href*="/demo/"]')
      .evaluateAll((xs) =>
        Array.from(
          new Set(
            xs
              .map((x) => x.getAttribute("href"))
              .filter((h) => h.includes("personali")),
          ),
        ),
      );
    assert.equal(links.length, 15);
    assert(!links.some((h) => h.includes("baptism")));
    for (const path of [
      "/demo/baptism",
      "/demo/baptism?personalize=1",
      "/demo/baptism/devices",
      "/templates/baptism",
      "/create/baptism",
    ]) {
      assert.equal(
        (await context.request.get(base + path)).status(),
        404,
        path,
      );
    }
    pass("Heaven's Petal absent and retired routes closed " + width);
    const prices = await db.query(
      "select registry_key,price_in_paise from public.templates where status='active' and draft_eligible and registry_key <> 'baptism'",
    );
    assert.equal(prices.rows.length, 15);
    for (const row of prices.rows) {
      const link = links.find((l) => l.split(/[/?]/)[2] === row.registry_key);
      assert(link, row.registry_key);
      const editor = await context.request.get(base + link);
      assert.equal(editor.status(), 200, link);
      assert((await editor.text()).includes("preview-editor"), link);
      await editor.dispose();
      const card = page.locator('a[href="' + link + '"]').first();
      const label = await card.evaluate(
        (el) => el.closest("article")?.innerText,
      );
      assert(
        label?.includes(
          "₹" + (row.price_in_paise / 100).toLocaleString("en-IN"),
        ),
        row.registry_key + " price",
      );
    }
    await page.goto(base + "/demo/noor/personalise");
    await page
      .getByRole("button", { name: "Preview", exact: true })
      .first()
      .waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (process.argv.includes("--autosave")) {
      await page.waitForLoadState("networkidle");
      const center = await page.locator(".studio-heading").evaluate((el) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      assert(Math.abs(center - width / 2) < 2, "centered title " + center);
      {
        const name = page.locator("#studio-couple-partnerOne");
        if (!(await name.isVisible()))
          await page.locator(".ux-editor-sections button").first().click();
        await name.fill("Maya");
        await page
          .locator(".ux-guest-toolbar")
          .getByText(/Text saved in this tab/)
          .waitFor();
        await page.reload();
        await page.waitForFunction(
          () =>
            document.querySelector("#studio-couple-partnerOne")?.value ===
            "Maya",
        );
      }
      pass("Guest title and tab save checks " + width);
    }
    await page.goto(base + "/sign-in");
    await page.getByLabel("Email address").fill(recoveryEmail);
    await page.getByLabel("Password").fill("new-password-fixture");
    await role(page, "button", "Sign in").click();
    await page.waitForURL(
      (url) => url.pathname === "/" || url.pathname === "/studio",
    );
    if (process.argv.includes("--autosave")) {
      await page.goto(base + "/templates");
      await page.waitForLoadState("networkidle");
      const heart = page
        .getByRole("button", { name: /save Noor.* to favourites/i })
        .first();
      await heart.click();
      await page
        .locator('.ux-favourite[aria-pressed="true"][aria-busy="false"]')
        .first()
        .waitFor();
      await page.reload();
      await page.waitForLoadState("networkidle");
      await page
        .getByRole("button", { name: /remove Noor.* from favourites/i })
        .first()
        .click();
      await page
        .locator(
          '.ux-favourite[aria-pressed="false"][aria-busy="false"][aria-label*="Noor"]',
        )
        .first()
        .waitFor();
      await page.reload();
      await heart.waitFor();
      pass("Wishlist add and remove survive reload " + width);
      await page.goto(base + "/create/noor");
      await page.waitForURL(/\/studio\/[a-f0-9-]+$/);
      await page.waitForLoadState("networkidle");
      if (width === 390)
        await page.locator(".ux-editor-sections button").first().click();
      const name = page.locator("#studio-couple-partnerOne");
      const newName = width === 1440 ? "Mira" : "Nila";
      await name.fill(newName);
      const status = page.locator(".ux-studio-toolbar [role=status]");
      await status.filter({ hasText: "Saving" }).waitFor();
      await status.filter({ hasText: "All changes saved" }).waitFor();
      await page.reload();
      assert.equal(await name.inputValue(), newName);
      pass("Private autosave survives reload " + width);
    }
    if (width === 1440 && process.argv.includes("--phones"))
      await phones(page, prices.rows);
    const data = {
      couple: { partnerOne: "Tara", partnerTwo: "Neel" },
      timeZone: "Asia/Kolkata",
      rsvp: { enabled: true },
      events: [
        {
          id: "wedding",
          title: "Wedding",
          startsAt: new Date(Date.now() + 864000000).toISOString(),
          venue: { name: "Synthetic Hall", address: "Test Lane" },
        },
      ],
    };
    const made = await post(page, "/api/drafts", {
      templateKey: "noor",
      schemaVersion: 1,
      data,
    });
    assert.equal(made.status, 201, "draft");
    const id = made.data.draft.id;
    const path = "/api/drafts/" + id;
    await page.goto(base + "/studio/" + id);
    await page.goto(base + "/cart");
    const img = await (
      await import("sharp")
    )
      .default({
        create: { width: 60, height: 60, channels: 3, background: "#daaf80" },
      })
      .png()
      .toBuffer();
    const ticket = await post(page, path + "/media", {
      type: "image/png",
      bytes: img.length,
    });
    assert.equal(ticket.status, 201, "upload ticket");
    const media = path + "/media/" + ticket.data.assetId;
    const put = await context.request.put(
      new URL(ticket.data.uploadUrl, base).href,
      {
        headers: { "Content-Type": "image/png", "If-None-Match": "*" },
        data: img,
      },
    );
    assert.equal(put.status(), 204, "upload");
    assert.equal((await post(page, media, {})).status, 200, "register");
    data.gallery = [
      {
        src: "https://media.yugma.invalid/" + ticket.data.assetId,
        alt: "Synthetic",
      },
    ];
    const saved = await context.request.put(base + path, {
      data: { schemaVersion: 1, expectedVersion: 1, data },
    });
    assert.equal(saved.status(), 200, "save");
    assert.equal(
      (await (await context.request.get(base + path)).json()).draft.data
        .gallery[0].alt,
      "Synthetic",
    );
    const slug = "launch-check-" + width,
      body = {
        expectedVersion: 2,
        confirmed: true,
        title: "Tara and Neel",
        slug,
      };
    assert.equal((await post(page, "/api/publish/" + id, body)).status, 403);
    await page.goto(base + "/checkout/" + id);
    const order = await post(page, "/api/create-order", { draftId: id });
    assert.equal(order.status, 200, "order");
    assert.equal(order.data.amount, 169900);
    const payment = {
      id: "pay_Synthetic" + width,
      order_id: order.data.order_id,
      amount: 169900,
      currency: "INR",
      status: "captured",
      captured: true,
      amount_refunded: 0,
      refund_status: null,
    };
    providerPayments.set(payment.id, payment);
    const verified = await post(
      page,
      "/api/verify-payment",
      paymentConfirmation(payment),
    );
    assert.equal(verified.status, 200, "capture");
    await page.goto(base + "/publish/" + id);
    const published = await post(page, "/api/publish/" + id, body);
    assert.equal(published.status, 200, "publish");
    await page.reload();
    const guest = await browser.newContext({
      viewport: { width, height: 880 },
    });
    const open = await guest.newPage();
    const link = base + "/i/" + published.data.slug;
    assert.equal((await open.goto(link)).status(), 200);
    assert((await open.content()).includes("Tara"));
    assert.equal(
      (await guest.request.get(link + "/photos/noor-0")).status(),
      200,
    );
    assert.equal((await guest.request.get(base + media)).status(), 401);
    await page.goto(base + "/studio/" + id + "/rsvp");
    await page.locator(".wish-empty").waitFor();
    const reply = {
      requestId: randomUUID(),
      name: "Fixture" + width,
      message: "Private note " + width,
      attendance: { status: "attending", guests: 2 },
    };
    for (let n = 0; n < 2; n++)
      assert.equal(
        (await post(open, "/api/invitations/" + slug + "/rsvp", reply)).status,
        200,
        "RSVP",
      );
    assert.equal(
      (
        await db.query(
          "select count(*)::int n from public.invitation_test_rsvps where invitation_id=$1",
          [id],
        )
      ).rows[0].n,
      1,
    );
    await page
      .locator(".wish-note")
      .filter({ hasText: reply.message })
      .waitFor({ timeout: 35000 });
    pass("Empty board to automatic refresh " + width);
    await open.reload();
    await page.goto(base + "/studio?view=drafts");
    await page.getByRole("heading", { name: "My invitations" }).waitFor();
    assert.equal(await page.locator(".rsvp-overview").count(), 0);
    const summary = page.locator(
      'a.rsvp-overview[href="/studio/' + id + '/rsvp"]',
    );
    for (const suffix of ["", "?view=published"]) {
      await page.goto(base + "/studio" + suffix);
      await summary.waitFor({ state: "visible" });
      assert((await summary.innerText()).includes("2 guests attending"));
    }
    await summary.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.screenshot({
      fullPage: true,
      path: resolve(evidence, "owner-" + width + ".png"),
    });
    await summary.click();
    await page.getByText(reply.name, { exact: true }).first().waitFor();
    await page
      .locator(".wish-note")
      .filter({ hasText: reply.message })
      .waitFor();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const downloaded = await downloadPromise;
    assert.equal(
      downloaded.suggestedFilename(),
      "YUGMA-RSVP-" + id.slice(0, 8) + ".csv",
    );
    const exported = await readFile(await downloaded.path(), "utf8");
    assert(
      exported.startsWith(
        "\uFEFFGuest,Attendance,Guest count,Message,Received at (UTC)",
      ) && exported.includes(reply.message),
    );
    pass("RSVP in All and Published, hidden in Drafts, CSV download " + width);
    assert.equal(
      (
        await guest.request.get(base + "/studio/" + id + "/rsvp/export", {
          maxRedirects: 0,
        })
      ).ok(),
      false,
    );
    assert(
      !(await page.locator("body").innerText()).includes(
        "Fixture" + (width === 390 ? 1440 : 390),
      ),
    );
    assert(!(await open.content()).includes("Private note " + width));
    const csv = await context.request.get(
      base + "/studio/" + id + "/rsvp/export",
    );
    assert(csv.ok() && (await csv.text()).includes("Private note " + width));
    const previous = recoveryUser;
    recoveryUser = {
      ...previous,
      id: randomUUID(),
      email: "other" + width + "@example.test",
    };
    await db.query("insert into auth.users(id) values ($1)", [recoveryUser.id]);
    await open.goto(base + "/sign-in");
    await open.getByLabel("Email address").fill(recoveryEmail);
    await open.getByLabel("Password").fill("new-password-fixture");
    await role(open, "button", "Sign in").click();
    await open.waitForURL(
      (url) => url.pathname === "/" || url.pathname === "/studio",
    );
    const foreign = await guest.request.get(
      base + "/studio/" + id + "/rsvp/export",
      { maxRedirects: 0 },
    );
    assert.equal(foreign.status(), 404);
    await open.goto(base + "/studio/" + id + "/rsvp");
    assert(!(await open.content()).includes("Private note " + width));
    recoveryUser = previous;
    pass(
      "owner RSVP summary and export, public and second-account isolation " +
        width,
    );
    await guest.close();
    await context.close();
    pass(
      width +
        "px: all prices, Noor editor, login, Studio, cart, synthetic photo, saved draft, checkout, verified capture, publication, private media isolation, guest viewing and RSVP deduplication",
    );
  }
}

async function verifyCustomerAccounts() {
  const context = await browser.newContext();
  const clean = await browser.newContext();
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", (error) =>
      console.error("Account browser error", error.message),
    );
    await page.goto(base + "/sign-in?mode=signup");
    await page.getByLabel("Email address").fill(recoveryEmail);
    await page.getByLabel("Password").fill("day-06-browser-fixture");
    await role(page, "button", "Create account").click();
    await page
      .getByRole("status")
      .filter({ hasText: "Check your email" })
      .waitFor();
    await page.goto(authLinks.get("/auth/confirm"));
    await page.waitForURL(base + "/");

    await context.clearCookies();
    await page.goto(base + "/sign-in");
    await role(page, "link", "Forgot your password?").click();
    await page.waitForURL("**/reset-password");
    await page.getByLabel("Email address").fill(recoveryEmail);
    await role(page, "button", "Send reset link").click();
    await page
      .getByRole("status")
      .filter({ hasText: "receive a reset link" })
      .waitFor()
      .catch(async (error) => {
        throw new Error(
          `Recovery email request did not complete. ${await page.locator("main").innerText()}`,
          { cause: error },
        );
      });
    const link = authLinks.get("/auth/recovery");
    const cleanPage = await clean.newPage();
    await cleanPage.goto(link);
    await cleanPage
      .getByRole("alert")
      .filter({ hasText: "reset link couldn’t be used" })
      .waitFor();
    await page.goto(link);
    await role(page, "heading", "Choose a new password").waitFor();
    await page
      .getByLabel("New password", { exact: true })
      .fill("new-password-fixture");
    await page.getByLabel("Confirm new password").fill("wrong-confirmation");
    await role(page, "button", "Save new password").click();
    await page
      .getByRole("alert")
      .filter({ hasText: "same password" })
      .waitFor();
    await page
      .getByLabel("New password", { exact: true })
      .fill("new-password-fixture");
    await page.getByLabel("Confirm new password").fill("new-password-fixture");
    await role(page, "button", "Save new password").click();
    await page.waitForURL("**/templates");
    await page.goto(base + "/reset-password");
    await role(page, "heading", "Reset your password").waitFor();

    await cleanPage.goto(base + "/sign-in");
    await cleanPage.getByLabel("Email address").fill(recoveryEmail);
    await cleanPage.getByLabel("Password").fill("day-06-browser-fixture");
    await role(cleanPage, "button", "Sign in").click();
    await cleanPage
      .getByRole("alert")
      .filter({ hasText: "couldn’t sign you in" })
      .waitFor();
    await cleanPage.getByLabel("Password").fill("new-password-fixture");
    await role(cleanPage, "button", "Sign in").click();
    await cleanPage.waitForURL(base + "/");
    pass(
      "Verified signup confirmation, browser-bound password recovery, confirmation mismatch, consumed reset context and sign-in with the new password.",
    );
  } finally {
    await context.close();
    await clean.close();
  }
}

try {
  await mkdir(evidence, { recursive: true });
  const directory = resolve(project, "supabase/migrations");
  await db.exec(
    await readFile(resolve(project, "supabase/fixtures/test-auth.sql"), "utf8"),
  );
  for (const name of (await readdir(directory))
    .filter((name) => name.endsWith(".sql"))
    .sort()) {
    await db.exec(await readFile(resolve(directory, name), "utf8"));
  }
  await listen(transport);
  const probe = createServer();
  await listen(probe);
  const port = probe.address().port;
  await close(probe);
  base = "http://127.0.0.1:" + port;
  const dataOrigin = "http://127.0.0.1:" + transport.address().port;
  app = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: project,
      stdio: "inherit",
      windowsHide: true,
      env: {
        ...process.env,
        SUPABASE_URL: dataOrigin,
        SUPABASE_PUBLISHABLE_KEY: publishableKey,
        SUPABASE_SECRET_KEY: serviceKey,
        SUPABASE_PRIVATE_MEDIA_BUCKET: "test-media",
        RAZORPAY_KEY_ID: "rzp_test_Day06Fixture",
        NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_Day06Fixture",
        RAZORPAY_KEY_SECRET: checkoutSecret,
        RAZORPAY_TEST_LOCAL_ENDPOINT: dataOrigin,
        RAZORPAY_WEBHOOK_SECRET: webhookSecret,
        CHECKOUT_STAGING_POLICIES: "true",
        STAGING_INVITATION_PUBLISHING: "true",
        STAGING_INVITATION_RSVP: "true",
        YUGMA_PAYMENT_MODE: "test",
        SITE_URL: base,
      },
    },
  );
  for (let attempt = 0; ; attempt++) {
    if (
      await fetch(base + "/sign-in")
        .then((response) => response.ok)
        .catch(() => false)
    )
      break;
    if (attempt >= 100 || app.exitCode !== null)
      throw new Error("Next.js startup failed");
    await delay(200);
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  if (process.argv.includes("--phase5")) {
    recoveryUser = {
      id: randomUUID(),
      email: recoveryEmail,
      role: "authenticated",
      aud: "authenticated",
      is_anonymous: false,
    };
    recoveryPassword = "new-password-fixture";
    await db.query("insert into auth.users(id) values ($1)", [recoveryUser.id]);
  } else await verifyCustomerAccounts();
  if (process.argv.includes("--legacy")) await verifyLegacy();
  else await verifyLaunch();
} finally {
  await browser?.close();
  app?.kill();
  await close(transport);
  await db.close();
}

async function verifyLegacy() {
  if (process.env.YUGMA_STOREFRONT_PHOTO_PREVIEW === "1") {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      recordVideo: { dir: evidence, size: { width: 390, height: 844 } },
    });
    const authPage = await context.newPage();
    try {
      await authPage.goto(base + "/sign-in?next=%2Fcreate%2Fafterglow");
      await role(authPage, "heading", "Sign in to YUGMA").waitFor();
      await authPage.waitForTimeout(900);
      await role(authPage, "link", "Create an account").click();
      await role(authPage, "heading", "Create your YUGMA account").waitFor();
      assert.equal(
        await authPage.locator('input[name="next"]').inputValue(),
        "/create/afterglow",
      );
      await authPage.waitForTimeout(950);
      await role(authPage, "link", "Already have an account? Sign in").click();
      await role(authPage, "heading", "Sign in to YUGMA").waitFor();
      await authPage.waitForTimeout(650);
    } finally {
      const video = authPage.video();
      await context.close();
      await video.saveAs(resolve(evidence, "authentication.webm"));
      await video.delete();
    }
  }
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
    ...(recordWalkthrough && {
      recordVideo: {
        dir: resolve(evidence, "recordings"),
        size: { width: 1280, height: 800 },
      },
    }),
  });
  await desktop.route("https://checkout.razorpay.com/v1/checkout.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.Razorpay = class {
    constructor(options) { this.options = options }
    on() {}
    open() { this.options.handler({ razorpay_order_id: this.options.order_id,
      razorpay_payment_id: "pay_Day06Fixture", razorpay_signature: "0".repeat(64) }) }
  }`,
    }),
  );
  let page = await desktop.newPage();
  if (recordWalkthrough) {
    walkthroughPage = page;
    walkthroughVideo = page.video();
    await page.goto(base + "/templates");
    await shot(page, "00-catalogue");
  }
  page.setDefaultTimeout(15000);
  page.on("pageerror", (error) =>
    console.error("Browser error", error.message),
  );
  await db.query(
    "update public.templates set price_in_paise=91700 where registry_key='afterglow'",
  );
  await page.goto(base + "/templates");
  await page.getByText("₹917 one-time", { exact: true }).waitFor();
  await page.goto(base + "/templates/afterglow");
  await page.getByText("₹917", { exact: true }).waitFor();
  await page.getByText("One-time test payment. No money is charged.").waitFor();
  await db.query(
    "update public.templates set price_in_paise=89900 where registry_key='afterglow'",
  );
  pass(
    "The catalogue and product detail displayed the active one-time Test Mode price from PostgreSQL.",
  );
  await page.goto(base + "/demo/afterglow");
  await page.getByRole("complementary", { name: "Demo preview" }).waitFor();
  await shot(page, "01-sample");
  await role(page, "link", "Open private Studio").click();
  await page.waitForURL("**/sign-in?*");
  await signUp(page, "day06-owner");
  await role(page, "link", "Start a new invitation").click();

  await page.waitForURL(/\/studio\/[0-9a-f-]+$/);
  const editor = new URL(page.url()).pathname;
  const id = editor.split("/").at(-1);
  const checkout = "/checkout/" + id;
  const review = "/publish/" + id;
  const endpoint = "/api/publish/" + id;
  assert.equal(
    (
      await post(page, endpoint, {
        title: "Incomplete fixture",
        slug: "incomplete-fixture",
        confirmed: true,
        expectedVersion: 1,
      })
    ).status,
    422,
  );
  await page.getByLabel("Partner 1 name").fill("Tara");
  await page.getByLabel("Partner 2 name").fill("Neel");
  await page.getByLabel("Wedding timezone").fill("Asia/Kolkata");
  await role(page, "button", "Add ceremony").click();
  await page.getByLabel("Ceremony name").fill("Wedding ceremony");
  await page
    .getByLabel("Date and time")
    .fill(
      new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10) +
        "T10:00",
    );
  await page.getByLabel("Venue name").fill("The Banyan Courtyard");
  await page.getByLabel("Venue address").fill("12 Fictional Lane, Jaipur");
  await page.getByLabel("Map link").fill("https://maps.example.test/venue");
  await page
    .locator("#studio-photo-file")
    .setInputFiles(resolve(project, "public/invitations/heirloom-demo.jpg"));
  const description = page.getByLabel("Photo description");
  await description.fill("A wedding invitation cover");
  await role(page, "button", "Save draft").click();
  await role(page, "link", "Continue to checkout").waitFor();
  await page.reload();
  await page
    .getByRole("complementary", { name: "Live cover preview" })
    .getByAltText("A wedding invitation cover")
    .waitFor();
  await role(page, "button", "Preview invitation").click();
  await page.getByRole("complementary", { name: "Demo preview" }).waitFor();
  await role(page, "button", "Back to editor").click();
  await shot(page, "02-studio-saved-photo");
  pass(
    "The sample led to account registration, a new draft, saved ceremony details and a verified cover upload.",
  );

  const row = async () =>
    (await db.query("select * from public.invitations where id=$1", [id]))
      .rows[0];
  const slug = "tara-neel-day-06";
  const guestPath = "/i/" + slug;
  const guestUrl = base + guestPath;
  const body = {
    title: "Tara & Neel",
    slug,
    expectedVersion: (await row()).version,
    confirmed: true,
  };
  assert.equal((await post(page, endpoint, body)).status, 403);
  assert.equal(
    (await post(page, endpoint, { ...body, paid: true })).status,
    400,
  );
  assert.equal(
    (await post(page, endpoint, { ...body, ownerId: (await row()).owner_id }))
      .status,
    400,
  );
  assert.equal((await fetch(guestUrl)).status, 404);
  assert.equal((await fetch(guestUrl + "/cover")).status, 404);
  assert.equal(
    (
      await fetch(base + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
    ).status,
    401,
  );
  const stranger = await browser.newContext();
  const strangerPage = await stranger.newPage();
  await strangerPage.goto(base + "/sign-in");
  await signUp(strangerPage, "day06-stranger");
  assert.equal((await post(strangerPage, endpoint, body)).status, 404);
  const photoId = (await row()).data.coverImage.src.split("/").at(-1);
  const privatePhoto = base + "/api/drafts/" + id + "/media/" + photoId;
  assert.equal(
    await strangerPage.evaluate(
      async (url) => (await fetch(url)).status,
      privatePhoto,
    ),
    404,
  );
  assert.equal((await fetch(privatePhoto)).status, 401);
  assert.equal((await fetch(base + "/api/drafts/" + id)).status, 401);
  await stranger.close();
  pass(
    "Unpaid, signed-out and cross-account publish requests were rejected. Unpublished page and cover returned 404.",
  );

  await page.goto(base + checkout);
  await role(page, "button", "Open Razorpay Test Mode").waitFor();
  await shot(page, "checkout");
  await role(page, "button", "Open Razorpay Test Mode").click();
  await page
    .getByText(
      "We couldn’t verify the checkout response. Check your payment status.",
    )
    .waitFor();
  assert.equal(await role(page, "link", "Review and publish").count(), 0);
  const order = "order_Day06Fixture1";
  assert.equal(providerOrders.size, 1);
  const payment = {
    id: "pay_Day06Fixture",
    order_id: order,
    amount: 89900,
    currency: "INR",
    status: "authorized",
    captured: false,
    amount_refunded: 0,
    refund_status: null,
  };
  providerPayments.set(payment.id, payment);
  const confirmation = paymentConfirmation(payment);
  providerPayments.set(payment.id, { ...payment, status: "failed" });
  assert.equal(
    (await post(page, "/api/verify-payment", confirmation)).data.state,
    "failed",
  );
  providerPayments.set(payment.id, payment);
  assert.deepEqual(await post(page, "/api/create-order", { draftId: id }), {
    status: 409,
    data: { state: "processing" },
  });
  await page.reload();
  await page.getByText("Processing payment. Your draft is saved.").waitFor();
  assert.equal(await role(page, "button", "Retry test payment").count(), 0);
  assert.equal(
    (await post(page, "/api/verify-payment", confirmation)).status,
    409,
  );
  await page.getByText("Processing payment. Your draft is saved.").waitFor();
  await shot(page, "03-payment-processing");
  assert.equal((await webhook(order, "captured", false)).status, 401);
  assert.equal((await post(page, endpoint, body)).status, 403);
  const eventId = randomUUID();
  assert.equal((await webhook(order, "captured", true, eventId)).status, 503);
  assert.equal(
    (await db.query("select count(*)::int as count from public.payment_events"))
      .rows[0].count,
    0,
  );

  await page.goto(base + "/studio");
  providerPayments.set(payment.id, {
    ...payment,
    status: "captured",
    captured: true,
  });
  // Return in a clean browser context with the owner session but no callback/sessionStorage.
  const returning = await browser.newContext({
    storageState: await desktop.storageState(),
  });
  const returnPage = await returning.newPage();
  await returnPage.goto(base + checkout);
  await role(returnPage, "link", "Review and publish").waitFor({
    timeout: 30000,
  });
  await returning.close();
  await page.goto(base + checkout);
  await role(page, "link", "Review and publish").waitFor();
  assert.equal((await fetch(guestUrl)).status, 404);

  failProviderReads = true;
  assert.equal((await webhook(order, "captured", true, eventId)).status, 503);
  failProviderReads = false;
  const duplicate = await Promise.all([
    webhook(order, "captured", true, eventId),
    webhook(order, "captured", true, eventId),
    webhook(order, "captured", true),
  ]);
  assert(duplicate.every((response) => response.status === 204));
  const confirmed = await db.query(
    "select status,gateway_payment_id,test_verification_source from public.orders where invitation_id=$1",
    [id],
  );
  assert.deepEqual(confirmed.rows, [
    {
      status: "test_verified",
      gateway_payment_id: payment.id,
      test_verification_source: "owner_check",
    },
  ]);
  assert.equal(
    (
      await db.query(
        "select count(*)::int as count from public.payment_events where outcome='verified'",
      )
    ).rows[0].count,
    1,
  );
  await shot(page, "04-payment-verified");
  pass(
    "A server-priced order, invalid callback, authorization-only denial, delayed capture, owner return without sessionStorage, retryable outage and concurrent webhook replays passed.",
  );
  await role(page, "link", "Review and publish").click();
  await role(page, "link", "Edit draft").click();
  await page
    .getByLabel("Welcome message")
    .fill("We look forward to celebrating with you.");
  await role(page, "button", "Save draft").click();
  await role(page, "link", "Continue to checkout").waitFor();
  assert.equal((await post(page, endpoint, body)).status, 409);
  await page.goto(base + review);
  await page.getByText("We look forward to celebrating with you.").waitFor();
  await page.getByLabel("Link ending").fill(slug);
  await page.getByRole("checkbox").check();
  await shot(page, "05-publish-review");
  await role(page, "button", "Publish invitation").click();
  await role(page, "heading", "Your invitation is ready.").waitFor();
  await role(page, "button", "Copy link").click();
  await page.getByText("Link copied.").waitFor();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    guestUrl,
  );
  assert.match(
    new URL(
      await role(page, "link", "Open WhatsApp").getAttribute("href"),
    ).searchParams.get("text"),
    /Tara & Neel/,
  );
  await shot(page, "06-desktop-share");
  pass(
    "The verified owner edited before publishing. An older review was rejected. Desktop copied the public URL.",
  );

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    permissions: ["clipboard-read", "clipboard-write"],
    storageState: await desktop.storageState(),
  });
  await mobile.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async (payload) => {
        window.sharedInvitation = payload;
      },
    });
  });
  const mobilePage = await mobile.newPage();
  await mobilePage.goto(base + review);
  await role(mobilePage, "button", "Copy link").click();
  await mobilePage.getByText("Link copied.").waitFor();
  assert.equal(
    await mobilePage.evaluate(() => navigator.clipboard.readText()),
    guestUrl,
  );
  await role(mobilePage, "button", "Share invitation").click();
  assert.equal(
    await mobilePage.evaluate(() => window.sharedInvitation.url),
    guestUrl,
  );
  await shot(mobilePage, "07-mobile-share");
  const guest = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const publicPage = await guest.newPage();
  const guestResponse = await publicPage.goto(guestUrl);
  assert.equal(guestResponse.status(), 200);
  assert.match(guestResponse.headers()["cache-control"], /no-store/);
  await role(publicPage, "heading", "Tara & Neel").waitFor();
  assert.equal(
    await publicPage
      .getByRole("complementary", { name: "Demo preview" })
      .count(),
    0,
  );
  const cover = publicPage.getByAltText("A wedding invitation cover");
  await cover.waitFor();
  assert.equal(
    new URL(await cover.getAttribute("src"), guestUrl).href,
    guestUrl + "/cover",
  );
  const directions = publicPage.getByRole("link", {
    name: /Get directions/i,
  });
  assert.equal(
    await directions.getAttribute("href"),
    "https://maps.example.test/venue",
  );
  const guestHtml = await publicPage.content();
  assert(
    !guestHtml.includes("/api/drafts/") && !guestHtml.includes("draft-media/"),
  );
  assert.equal(
    await publicPage
      .locator('meta[property="og:title"]')
      .getAttribute("content"),
    "Tara & Neel",
  );
  assert.equal(
    await publicPage.locator('link[rel="canonical"]').getAttribute("href"),
    guestUrl,
  );
  const shareImage = await publicPage
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  assert.ok(shareImage?.startsWith(base + "/brand/"));
  assert.match(
    (await guest.request.get(shareImage)).headers()["content-type"],
    /^image\//,
  );
  assert.equal(
    (await guest.request.get(guestUrl + "/cover")).headers()["content-type"],
    "image/webp",
  );
  await shot(publicPage, "08-incognito-public");
  if (recordWalkthrough) {
    const ownerCookies = await desktop.cookies();
    await desktop.clearCookies();
    await page.goto(guestUrl);
    await role(page, "heading", "Tara & Neel").waitFor();
    await shot(page, "09-walkthrough-guest");
    await page.close();
    await walkthroughVideo.saveAs(
      resolve(evidence, "customer-walkthrough.webm"),
    );
    await walkthroughVideo.delete();
    await desktop.addCookies(ownerCookies);
    page = await desktop.newPage();
    page.setDefaultTimeout(15000);
  }
  pass(
    "Mobile copy and Web Share received the correct URL. A fresh anonymous context rendered the cover, metadata and invitation without a watermark.",
  );

  await page.goto(base + editor);
  await page.waitForURL(base + review);
  await role(page, "heading", "Your invitation is ready.").waitFor();
  const retry = await post(page, endpoint, {
    ...body,
    slug: "different-link",
  });
  assert.equal(retry.status, 200);
  assert.equal(retry.data.slug, slug);
  await page.goto(base + "/studio");
  await role(page, "link", "View and share").waitFor();
  await verifyAttemptIsolation(page, guest, id, body);
  await verifyPaymentModes(id);
  assert.equal(
    (
      await sendWebhook({
        event: "payment.dispute.created",
        payload: {
          payment: { entity: payment },
          dispute: {
            entity: { id: "disp_FundingFixture", payment_id: payment.id },
          },
        },
      })
    ).status,
    204,
  );
  assert.equal((await guest.request.get(guestUrl)).status(), 404);
  assert.equal((await guest.request.get(guestUrl + "/cover")).status(), 404);
  const refundNotice = {
    event: "refund.processed",
    payload: {
      payment: { entity: { ...payment, status: "captured" } },
      refund: {
        entity: {
          id: "rfnd_Day06Partial",
          payment_id: payment.id,
          status: "processed",
        },
      },
    },
  };
  const refundId = randomUUID();
  providerPayments.set(payment.id, {
    ...payment,
    status: "captured",
    captured: true,
    amount_refunded: 150,
    refund_status: "partial",
  });
  failProviderReads = true;
  assert.equal((await sendWebhook(refundNotice, true, refundId)).status, 503);
  const held = await guest.request.get(guestUrl);
  assert.equal(held.status(), 404);
  assert.match(held.headers()["cache-control"], /no-store/);
  assert(!/og:title[^>]*Tara|draft-media\//.test(await held.text()));
  assert.equal((await guest.request.get(guestUrl + "/cover")).status(), 404);
  assert.equal((await post(page, endpoint, body)).status, 403);
  failProviderReads = false;
  assert.equal((await sendWebhook(refundNotice, true, refundId)).status, 204);
  assert.equal((await sendWebhook(refundNotice, true, refundId)).status, 204);

  providerPayments.set(payment.id, {
    ...payment,
    status: "captured",
    captured: true,
  });
  assert.equal((await webhook(order, "captured")).status, 204);
  assert.equal((await guest.request.get(guestUrl)).status(), 404);
  await page.goto(base + review);
  await role(page, "heading", "Guest access unavailable").waitFor();
  await role(page, "heading", "Tara & Neel").waitFor();
  const privateCover = page.getByAltText("A wedding invitation cover");
  await privateCover.waitFor();
  const privatePhotoUrl = new URL(await privateCover.getAttribute("src"), base)
    .href;
  assert.equal(
    await page.evaluate(
      async (url) => (await fetch(url)).status,
      privatePhotoUrl,
    ),
    200,
  );
  assert.equal((await guest.request.get(privatePhotoUrl)).status(), 401);
  providerPayments.set(payment.id, {
    ...payment,
    status: "refunded",
    captured: true,
    amount_refunded: 89900,
    refund_status: "full",
  });
  assert.equal(
    (
      await sendWebhook({
        ...refundNotice,
        payload: {
          ...refundNotice.payload,
          refund: {
            entity: {
              id: "rfnd_Day06Full",
              payment_id: payment.id,
              status: "processed",
            },
          },
        },
      })
    ).status,
    204,
  );
  assert.deepEqual(
    (
      await db.query(
        "select o.status, o.test_entitlement, i.share_slug from public.orders o join public.invitations i on i.id=o.invitation_id where o.invitation_id=$1",
        [id],
      )
    ).rows,
    [
      {
        status: "test_verified",
        test_entitlement: "revoked",
        share_slug: slug,
      },
    ],
  );
  assert.equal((await guest.request.get(guestUrl)).status(), 404);
  assert.equal((await guest.request.get(guestUrl + "/cover")).status(), 404);
  pass(
    "Late authorization held checkout after reload. Partial and full refunds removed guest content, metadata and cover while preserving the owner preview, receipt and slug.",
  );
  await db.query("update public.invitations set status='revoked' where id=$1", [
    id,
  ]);
  assert.equal((await guest.request.get(guestUrl)).status(), 404);
  assert.equal((await guest.request.get(guestUrl + "/cover")).status(), 404);
  await db.query(
    "delete from public.payment_events where order_id in (select id from public.orders where invitation_id=$1)",
    [id],
  );
  for (const table of ["assets", "orders"])
    await db.query(`delete from public.${table} where invitation_id=$1`, [id]);
  await db.query("delete from public.invitations where id=$1", [id]);
  assert.equal((await guest.request.get(guestUrl)).status(), 404);
  assert.equal((await guest.request.get(guestUrl + "/cover")).status(), 404);
  pass(
    "The editor and Studio returned to sharing. Duplicate publish returned the original slug. Revocation and deletion removed the page and photo.",
  );
  await writeFile(
    resolve(evidence, "playwright-results.json"),
    JSON.stringify(
      {
        environment:
          "Loopback production build, PostgreSQL via PGlite, fixture Supabase Auth and Storage, signed webhook and authoritative provider HTTP fixtures",
        routes: { editor, checkout, review, public: guestPath },
        checks,
      },
      null,
      2,
    ) + "\n",
  );
}
