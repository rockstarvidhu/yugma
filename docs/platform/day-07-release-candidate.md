# Day 07 release candidate and Week 2 blockers

Recorded 29 November 2026. Release branch `fix/release-cx`. The public staging gate is open until the hosted and human checks below have evidence.

## Part A · Customer experience

| Check | Evidence | Status |
| --- | --- | --- |
| Viewports | Home, catalogue and Afterglow detail measured 0 px horizontal overflow at 320, 375, 390, 430, 768 and 1440 px. [Screenshots and machine-readable results](../../artifacts/release/day-07/cx/) | Local pass |
| Interaction | Visible keyboard focus, keyboard carousel navigation, touch swipe and reduced-motion ribbon behavior. At 390 px, the hero loaded on an emulated 350 ms / 56 KiB/s downlink. [Throttled screenshot](../../artifacts/release/day-07/cx/390-throttled.png) | Local pass |
| Storefront truth | Afterglow is available to preview and edit. Other storefront concepts say “Coming soon”. Public purchases stay closed. One-time Test Mode prices come from the active server template price when configured. | Local pass |
| Search and sharing | Browser fetched title, description, canonical and real Open Graph images for home, catalogue and Afterglow. The anonymous guest invitation served brand art in metadata and the uploaded photo through its public cover route. Staging returned `noindex`, blocked crawling and omitted sitemap entries. | Local pass. Repeat over hosted HTTPS |
| Support and legal | Support, privacy, terms, delivery and refunds, and Test Mode information returned 200 and got 390 px screenshots. | Links pass locally. Confirm monitored inbox and approve drafts |
| Customer walkthrough | [Customer walkthrough video](../../artifacts/release/day-07/flow/customer-walkthrough.webm) shows the local catalogue, sample, Studio draft, fixture checkout and anonymous guest invitation. The fixture uses fictional details and simulates providers. | Local pass. Capture provider-backed staging run |
| Customer trials | [Moderator guide and two observation sheets](day-07-customer-trials.md). | Awaiting two participants |

## Part B · Platform, payments and data

| Check | Evidence | Status |
| --- | --- | --- |
| Dependencies | `npm audit --omit=dev` reported zero findings. The full scan initially reported seven moderate entries from one `minimatch` advisory in the lint toolchain. The compatible lockfile update moves `typescript-eslint` 8.72.1 → 8.74.0 and its affected `minimatch` 10.2.6 → 11.0.9. The patch audit reported zero findings. [Advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249) | Local pass |
| Authorization and payment | Six native PostgreSQL suites covered draft/media ownership and quota, unpaid or cross-account publication, entitlement and attempts. The browser fixture verified signature rejection, server-controlled pricing, replay and reconciliation, signed-out and cross-account denial, and removal of held/refunded guest content. [Database report](../../artifacts/release/day-07/database-results.json) · [Browser report](../../artifacts/release/day-07/flow/playwright-results.json) | Local pass. Repeat on staging services |
| Backup and incident rehearsal | PostgreSQL 16.16 applied ten migrations, created a schema export and a custom-format archive, restored a separate database with matching draft fingerprint, and reran draft authorization. The fictional dump and restore took 1.54 seconds. The browser fixture exercised an upstream outage and idempotent resend after recovery. | Local pass. Hosted DB and matching R2 recovery pending |
| Metrics | Web liveness returned 200 with `no-store`. The cold 390 px hero image transferred 304,836 encoded bytes. See [staging operations](day-07-operations.md) for liveness, log correlation, alerts and cost assumptions. | Local measurements recorded. Hosted alerts and billing settings pending |
| Deploy | The Vercel account exists and needs a dedicated YUGMA staging project. Supabase staging project identity and R2 access are awaiting confirmation. The connected Supabase project’s migration history requires comparison against the repository and actual schema before applying upgrades. | Blocked on isolated provider setup |

## Week 2 launch blockers

Proposed owners and dates for review. Green means the listed work has evidence. Yellow means further approval or verification remains. Red means a hosted release gate is blocked.

| Status | Priority | Gate | Proposed owner | Target |
| --- | --- | --- | --- | --- |
| 🟢 Green | P0 | Local responsive, metadata, SQL authorization, backup and payment fixture checks | Soorya Dayal Sajeev / Vidhu Vinod | 29 Nov 2026 |
| 🔴 Red | P0 | Provision isolated Vercel, Supabase and R2 and verify staging HTTPS, Auth callback and R2 CORS | Soorya Dayal Sajeev / Vidhu Vinod | 30 Nov 2026 |
| 🔴 Red | P0 | Record real Razorpay Test Mode webhook delivery, published invitation from an external browser, and hosted negative checks | Vidhu Vinod | 1 Dec 2026 |
| 🔴 Red | P0 | Confirm Supabase migration baseline and anonymous projection grants. Review password protection in the confirmed staging project. Rehearse DB plus R2 recovery | Vidhu Vinod | 1 Dec 2026 |
| 🟡 Yellow | P1 | Verify monitored support inbox, approve policies and agree on retention periods | Soorya Dayal Sajeev | 2 Dec 2026 |
| 🟡 Yellow | P1 | Run two customer trials and review the hosted walkthrough | Soorya Dayal Sajeev | 2 Dec 2026 |
| 🟡 Yellow | P1 | Connect external uptime, error and webhook alerts. Agree on monthly budget and configure spend controls | Vidhu Vinod | 2 Dec 2026 |
| 🔴 Red | P0 | Review both parts and sign for release after the hosted evidence and trial notes are attached | Soorya Dayal Sajeev / Vidhu Vinod | 3 Dec 2026 |

| Readiness | Signature | Date |
| --- | --- | --- |
| Developer A · UX | Pending human sign-off | Pending |
| Developer B · Security and operations | Pending human sign-off | Pending |

The release PR stays in draft until hosted evidence, human trial notes and developer review are complete.
