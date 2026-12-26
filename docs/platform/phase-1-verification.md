# YUGMA Phase 1 verification

Production project dmdmbypjaxbrmjtamogs. Staging project lwmctunvljdwpxlxmfdl. This supersedes the older audit counts. Public launch remains on hold.

## Verified

- Scheduled recovery point shown with Restore on 24 December 2026 at 02:57:01 UTC before migration. No restore drill, PITR change or separate photograph backup. Recovery cannot restore deleted image bytes.
- The migration history index repair was validated before retry. All 39 migration names matched repository order. Supabase assigns versions independently, so compare names and SQL before any future push.
- Applied cart_dismissals, baptism_private_drafts, all_of_us, contact_sheet, wedding_issue, issue_venue, under_the_same_sky, after_hours, wedding_gazette, kalyani_checkout, launch_catalogue, wedding_retention and launch_jobs.
- All six invitation rows matched the original aggregate fingerprint excluding only the four new date fields. Five accounts, one asset, one private object and zero orders. Five undated drafts. One unpaid legacy draft past day four remains editable except for the elapsed date. No expiries through 1 January. No cleanup jobs or backlog.
- All nine public tables have RLS. No anonymous table writes, unvalidated public constraints or invalid public indexes. Thirteen checked job, lock, reservation and receipt functions deny anonymous and authenticated execution and permit service_role. Advisory exceptions include intentionally restricted tables without client policies, a published guest projection requiring a captured order, and an owner-scoped cart count. Leaked password protection is flagged as off.
- Private production bucket limits are 5242880 bytes and JPEG, PNG and WebP. No client Storage policies. One matched object and asset, no missing or orphaned files. Production upload tests deferred.
- All 16 catalogue entries active and draft eligible. The Long Way is INR 1,299. Local build, typecheck, lint, format and 566 tests passed. Synthetic local checkout and publication passed at 390 and 1440 pixels. No live payment or production mail test.
- Vercel main deployment 95046ca6426c684f66aaf3888e5d6a5e73127189 serves www.yugma.co.in. Robots disallows all. No Vercel schedules listed or database cron table. No live gateway keys or payment mode visible in project variables. Exact masked values unverified.

## Before deployment

1. Phase 2 omits all schedule registrations. Keep handlers disabled. Confirm a compatible plan before any later five-minute schedule deployment.
2. Confirm Production SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY and SUPABASE_PRIVATE_MEDIA_BUCKET belong to Production. Configure Preview separately with staging only and confirm SITE_URL per environment. Do not share keys. Current Preview lacks visible Supabase entries.
3. Separate YUGMA_ENABLE_LIVE_CHECKOUT and YUGMA_ALLOW_INDEXING by environment and keep both false. Keep YUGMA_RECEIPT_RETRIES, YUGMA_RECONCILIATION, YUGMA_PRESERVATION_EMAILS and YUGMA_WEDDING_RETENTION disabled. Keep CRON_SECRET server-only.
4. Before activation configure Razorpay live keys and webhook signing secret, Resend sender and credentials, legal URLs and failure alerts. Confirm webhook delivery, settlement eligibility and signature handling under separate approvals. Review leaked password protection with the owner.
5. Require separate approval for deployment, controlled tests, live purchase and mail verification, cleanup and launch. Rerun aggregate deadlines before enabling cleanup. Do not infer Production behavior from staging tests.

## Recovery

Keep the current deployment as the pre-release rollback target. Before traffic, verify the previous build remains compatible with the migrated schema. For an incident suspend new orders while keeping webhook processing available. After retention activation never roll back to a build that ignores expiry. Use a compatible forward fix instead. For database recovery pause writes and workers, obtain owner authorization, select a verified recovery point, reconcile payment events and email receipts against providers, recheck expiry and missing objects before restoring access. Do not replay financial events or deletion blindly.
