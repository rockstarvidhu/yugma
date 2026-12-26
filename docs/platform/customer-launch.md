# Customer launch

Deploy this release to staging first. Apply the payment-mode, all-template checkout, guest-link expiry and payment receipt migrations before deploying the app that calls them. Verify a fresh Test Mode purchase for each public template and an existing Test Mode guest link. Keep the migrations in place if rolling back only the staging app.

## Production setup

1. Create a separate production Vercel project and attach the approved HTTPS domain. Set `SITE_URL` to that origin. Confirm sign-in returns, guest links and payment delivery all use the production host. [Vercel custom domains](https://vercel.com/docs/domains/working-with-domains/add-a-domain)
2. Provision a separate production Supabase project and private media bucket. Apply migrations in order and configure the project URL, publishable key, server secret and bucket from [`.env.example`](../../.env.example). Confirm server-only credentials are scoped to the production deployment. [Supabase private buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals)
3. Set the production Auth Site URL and allow the `/auth/confirm` and `/auth/recovery` callbacks on the exact production host, including the query parameters Supabase uses for PKCE. Set up custom SMTP with the production sender and confirm email signups. Send a signup and reset message to an external test inbox, open each link in the browser that requested it and verify that it reaches the correct account. Enable `YUGMA_CUSTOMER_SIGNUP` when the sender and redirects are ready. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
4. Review the built-in Terms and Delivery and refunds pages. They tell customers to preview the design before buying, explain that purchases are final for change of mind, and direct payment and delivery questions to support. Publish the approved privacy policy and set its HTTPS URL in `YUGMA_LIVE_PRIVACY_URL`. Set `STOREFRONT_SUPPORT_EMAIL` and `CHECKOUT_SUPPORT_EMAIL` to `yugma.designs@gmail.com`. Send a test enquiry before launch.
5. Set `YUGMA_PAYMENT_MODE=live` and leave both staging flags disabled. Set the same `rzp_live_` key ID in both Razorpay key ID variables. Add the live API secret and a separate webhook signing secret through the production environment configuration. Confirm automatic capture and subscribe the live merchant account to the supported payment, refund and dispute events on `/api/webhooks/razorpay`. [Razorpay integration steps](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) · [Supported events and status handling](day-06-verified-fulfilment.md)
6. Configure alerts for failed webhook delivery, repeated application errors, uptime and spend. Record owners and verify one alert reaches them. Verify Supabase database restore procedures. Customer photographs live only in private Supabase Storage and are excluded from database backups.
7. Verify a sender domain in Resend and configure `RESEND_API_KEY`, `YUGMA_RECEIPT_FROM`, and `YUGMA_RECEIPT_JOB_SECRET` in production. Schedule `POST /api/internal/payment-receipts` every five minutes with `Authorization: Bearer <YUGMA_RECEIPT_JOB_SECRET>` and monitor for failing runs. This retries purchase confirmations independently of the Razorpay webhook. Replies go to YUGMA support. [Resend email API](https://resend.com/docs/api-reference/emails/send-email)

## Pilot and opening sales

The launch pricing migration sets server-side, one-time INR prices for all seven public templates.

| Collection           | Templates                                           |  Price |
| -------------------- | --------------------------------------------------- | -----: |
| Signature Collection | Mazha, Noor, Scribbled With Love                    | ₹1,699 |
| Standard             | Vow in Velvet, The Terrace, Temple Vows, Entre Nous | ₹1,299 |

Before opening sales, confirm `status = 'active'` and `draft_eligible = true` for all seven rows and verify that the catalogue and checkout display the same amounts. The pricing migration leaves activation separate.

Wedding editing locks at the start of day four after the ceremony in India. The guest link, photos and RSVPs close at midnight IST at the start of the three-calendar-month anniversary. See [wedding retention](wedding-retention.md). The payment confirmation email goes to the customer’s confirmed account email after a verified live payment, with a text receipt attached. Test Mode sends no purchase confirmations. If a receipt stays unsent for 23 hours after its first send attempt, reconcile the provider record before any manual resend because Resend’s idempotency keys last 24 hours. [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys)

Keep `YUGMA_ENABLE_LIVE_CHECKOUT=false` during setup. With an agreed access window and explicit approval for a real charge and refund, enable checkout for a controlled production pilot. From a customer browser, sign up, confirm the email, upload a photo, save the draft, pay, and publish. Confirm the captured amount and webhook delivery in Razorpay and open the personalized invitation and photo as a signed-out guest. Verify the receipt reaches the customer and verify refund and guest-link behavior against the approved policy. Open sales once the pilot, backup and alert checks pass and all seven designs have completed the signed-out guest flow in staging.

To pause new purchases, set `YUGMA_ENABLE_LIVE_CHECKOUT=false` and redeploy. Keep the live payment mode, keys and webhook configured so existing orders can reconcile, paid customers can publish, and active links can continue to resolve. Keep live order records and their mode on rollback. Use the existing payment runbook to investigate provider delays and outstanding events.
