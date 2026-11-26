# YUGMA V3 storefront review

## Preview

Open [the local visual-review build](http://127.0.0.1:3204/). Scroll from the hero to Our Purpose, stop while the words appear, then continue to the collection. Open Explore Afterglow and use the browser Back button. Below the collection, pause on the crossing ribbons, scroll in either direction and try the pause control.

To reproduce from this worktree with the supplied Batch 04 artwork:

```sh
npm ci
node scripts/prepare-storefront-art.mjs "$HOME/Downloads/YUGMA_Batch_04"
npm run build
YUGMA_STOREFRONT_PHOTO_PREVIEW=1 npm run start -- --hostname 127.0.0.1 --port 3204
```

The photo flag is for local visual review. The public configuration has a separate fallback. The recoverable V2 baseline is `90e39c3992cba258137d01d4762e876ff29a6c7a`. The branch includes main at `5f4c88720404d5789a4d575956ae2637001c81a4`.

## Visual and interaction review

| Area                        | Implementation and observed result                                                                                                                                                                                                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero and Purpose            | The hands stay near the center while the photograph recedes into the ivory architecture. In the first mobile pass the outgoing copy was too faint over the light background. The final pass shortens its overlap and delays the incoming words.                                                            |
| Purpose and collection      | Native scrolling blends the architecture and botanical light through shared sticky backgrounds. The carousel arrives as a group. The same scroll position restores the environment on reversal.                                                                                                            |
| Headings                    | Each phrase has a single accessible reading and reserves its final layout. Words fade over 580 ms with an 85 ms stagger. The eight Purpose words finished at unchanged scroll position in Chrome. Reduced-motion and JavaScript-disabled sessions retain readable headings.                                |
| Collection and product      | Hover, swipe, arrows and keyboard move the selection. Afterglow opens the dedicated product page. Chrome and WebKit both animated the same named cover on navigation and Back. An interrupted navigation restored Afterglow at the original collection position. Concept invitations have no order action. |
| Botanical light and ribbons | A slow botanical illumination cycle plays in the collection. The forest ribbon crosses in front of the ivory ribbon. They travel in opposite directions, accelerate with scroll speed, and return to idle after either scroll direction. Offscreen transforms stopped. Both ribbons share a pause control. |
| Information and closing     | How It Works sits directly below the ribbons. Explore and Invitation Help use available destinations. The availability disclosure remains visible. Checkout policy links follow the same staging flag as their destination. Unsupported FAQ and contact destinations are omitted.                          |

The primary changes are in the storefront scene and carousel components, KineticText, CrossingRibbons, ProductTransition, the product page and storefront CSS. Storefront tests and the browser verification script cover the updated flow. Brand icons and the generic social image derive from the reconstructed marks. The payment, entitlement, publication and private-media implementations are inherited from main.

## Verification

- Installation, ESLint, formatting, TypeScript, 316 Vitest tests in 20 files and the production build passed.
- Production Chrome covered 320 × 568, 375 × 812, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768, 1366 × 768, 1440 × 900 and 1920 × 1080. WebKit covered 390 × 844 and 1440 × 900. Primary chapters and carousel controls fit the resting viewports. The browser checks reported no horizontal overflow or page errors.
- Browser checks included touch swiping, keyboard interaction, direct loading, history restoration, reduced motion, viewport rotation, 200% zoom/reflow, the public artwork fallback and JavaScript-disabled navigation. Physical iOS browser chrome and spoken screen-reader output still need device-level review.
- Local PostgreSQL suites and upgrade fixtures passed, including twelve concurrent fulfilments, eight concurrent publications and six legacy replays. The loopback browser journey used PGlite and simulated external services for private draft ownership, media, server pricing, checkout, holds, refunds, disputes, publication and revocation. Hosted Supabase, R2 and Razorpay require separate staging verification.

## Performance and limits

During a 4.2-second automated mobile chapter scroll, Chrome recorded a 33.4 ms p95 frame interval, three layouts costing 0.41 ms in total and 149 style recalculations costing 143 ms. On a separate 27-second mobile ribbon sample the p95 interval was 16.8 ms across 1,625 callbacks. Each track wrapped three times. Measured ribbon speeds were about 36 px/s at rest, 111 and 138 px/s during downward and upward movement, 36 px/s after settling and zero when paused. Results are specific to this machine and these interactions.

Final artwork and mark approval, hero photography rights and quality, commercial pricing and policies, public support contact, and hosted-service verification remain launch gates. Device testing should include a slower phone, expanding browser chrome and assistive technology.
