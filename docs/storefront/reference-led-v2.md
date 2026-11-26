# Storefront refinement V2

The visual branch at `170f633` used the same pre-storefront tree as main at `2449ecc`. Merge `f429784` integrates main at `5f4c887`, including PR #26. The earlier 294-test visual report predates the additional checkout and media regressions. The integrated Vitest run passed 316 cases in 20 files. Database migrations, payment verification and entitlement services match that main revision.

## Local preview

From this worktree, with the supplied Batch 04 directory extracted locally, run the following commands.

```sh
npm ci
node scripts/prepare-storefront-art.mjs "$HOME/Downloads/YUGMA_Batch_04"
npm run build
YUGMA_STOREFRONT_PHOTO_PREVIEW=1 npm run start -- --hostname 127.0.0.1 --port 3198
```

Open the [homepage](http://127.0.0.1:3198) or the [Afterglow product page](http://127.0.0.1:3198/templates/afterglow). A fresh browser tab session shows the botanical arrival. With the photo review switch disabled, the public site serves the forest treatment and omits concept cards. The demo editor works locally. Private editing and account registration depend on the existing service configuration and staging gates.

## Visual review findings

- All six supplied SVGs match the vector review kit byte for byte. The standalone ivory mark identifies the home link. The hero uses the ivory wordmark. The closing ribbon alternates the forest wordmark and standalone mark. Earlier polygon files are recoverable at `170f633`. The kit supplies a Bézier reconstruction for approval. The existing raster social cards, touch icons and install icons retain their separately supplied artwork.
- Chrome rendered the oversized wordmark at 1137.59 × 270.73 CSS pixels on desktop and 351 × 83.53 on mobile. The measured ink bounds fit inside the supplied padded 1832 × 436 viewBox. The U bowl and G tail read smoothly in the paired captures. The G descender, A counter and fine strokes remained visible at desktop DPR 1 and 2 and mobile DPR 2 and 3.
- The first-session overlay starts during HTML parsing. The hero photograph, purpose canopy and collection foreground move at different rates during native scrolling. The architectural artwork is a composite with a feathered foreground treatment. The collection accepts hover, drag, touch, keyboard and arrows. Only registered listings link to product pages. The footer ribbon follows absolute scroll position and holds still when scrolling stops.
- Visual inspection led to enlarging the real, watermarked cover on the Afterglow detail page. The public product page links directly to the demo and editor and keeps pricing conditional on the existing private test configuration.

## Verification

ESLint, Prettier, TypeScript, Vitest and the production build passed. Chromium covered 320, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. WebKit covered 390 and 1440. Checks included repeat arrival, reduced motion, no JavaScript, reflow, image fallback, desktop hover and keyboard, mobile swipe and tap, product navigation, editor entry, marquee reversal and stationary position. Sampled initial Chromium layout shift stayed below 0.0002 on loopback.

The fixture-backed browser journey covered account registration, private draft and cover creation, server pricing, payment verification, ownership, publication and guest revocation. Disposable native PostgreSQL passed the six standard suites, seeded upgrade cases, twelve concurrent fulfilments and eight publication requests. Hosted authentication, storage and payment verification remain staging gates.

To reproduce the walkthroughs, start the preview and set `PREVIEW_URL`. The script accepts external Playwright through `PLAYWRIGHT_MODULE`, an optional `CHROME_PATH`, and an output directory through `STOREFRONT_EVIDENCE_DIR`.

```sh
node scripts/verify-reference-storefront.mjs
node scripts/verify-reference-storefront.mjs --webkit
node scripts/verify-reference-storefront.mjs --motion
```

Run the same script with `--fallback` against an instance with photographic review mode disabled. The disposable end-to-end journey is in `scripts/verify-publish-flow.mjs`.

Final brand sign-off, commercial artwork clearance, public pricing and support decisions, and hosted staging verification remain open.
