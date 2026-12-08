# Noor activation and legacy retirement

Noor has a public sample, a canonical registry definition and the existing Studio editor. Its database row starts in demo state. The feature branch adds a payment-mode-bound publication projection, same-origin gallery routes, existing-owner draft and receipt compatibility, and scoped guest responses using the existing RSVP persistence and limits.

Afterglow and Heirloom have no active product, demo or new-invitation route. Their database records and IDs remain available to existing invitations and receipts. The migration disables their draft eligibility and active sale status. The legacy renderer is reached only through verified existing invitation flows.

## Hosted inventory and sequencing

The checkout used for this work had no authorised hosted Supabase, object-storage or provider configuration. Existing hosted record counts and outstanding entitlements are unknown. No hosted schema was changed. Before release, have an authorised operator record aggregate counts grouped by legacy template key, invitation state, payment mode and entitlement, plus counts of gallery/cover assets and RSVP rows. Back up the relevant tables and object keys privately under the current retention policy. Do not copy guest details into release notes.

1. Run the migration on staging. Verify previously entitled legacy guest links and private drafts still work, check pending receipts for reconciliation, and verify the retired product/demo/create paths and new-order request return unavailable.
2. Verify the server-side Noor price is ₹2,999 INR (299900 paise), with no discount. The migration sets this on the unpriced demo row and preserves any existing configured amount. Resolve any preconfigured mismatch on the template row before activation. Enable draft eligibility and active status on staging for verification. Confirm the checkout UI, a newly reserved order and the captured amount agree.
3. Verify Supabase Auth sessions and RLS, private media upload and authorised delivery, then exercise Razorpay Test Mode capture, callback, webhook replay, reconciliation and refunds. Verify that a live-mode lookup cannot use a test receipt.
4. Publish a fictional paid Noor invitation. Check Arabic and English content, dates, private gallery scope, asset revocation, RSVP rate limits, repeat submission, owner dashboard visibility and cross-account denial. Check physical browsers and obtain native Arabic editorial review.
5. Enable the existing live-mode configuration only after the required payment, policy and infrastructure gates are satisfied. Preserve orders, payments, guest data and published slugs during retirement.

## Audio

The exact supplied file is `Asalayavale-iPendu-Com-trim (1).wav`, SHA-256 `aa2ea7c8b7ba3ca9765146d8a1e3a77d9455829e804a7729ee205fe6f4cf8d88`. Its commercial embedding and distribution rights remain unverified. It can be exercised privately through the pre-existing loopback-only review route. Public Noor demos and guest invitations are silent. No replacement soundtrack is used.
