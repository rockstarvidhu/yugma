# Mazha Phase 1

Run the app locally and open `/dev/mazha`. For production-mode visual QA, use
`npm run build` followed by
`YUGMA_MAZHA_PREVIEW=1 npm run start -- --hostname 127.0.0.1 --port 3520`.
The flag enables only this development route on a local production instance.
The route responds with 404 on Vercel and in production without the flag.
Mazha has no storefront listing, public invitation route, or Studio registration.

## Assets

The source is the approved `mazha-production-assets` pack. Verify the
two review boards and the 31 illustration files against its manifest before
preparing another export. The rear-facing couple is the original 270 × 189 PNG,
SHA-256 `2ed1425a64dc7bacfbfac7f59dd4bd6926bc48cc820c11e5e95fc05c78178839`.
Its colours, masking, proportions and pose are unchanged. The complete source
pack stays outside the repository.

- The open and underside umbrella views inform the rig geometry. The renderer
  uses the supplied closed illustration, shaft and charcoal fabric. A cropped
  underside WebP is the static fallback.
- The landscape plates and paper were exported as WebP. Selected decorative
  cutouts and the torn edge were exported as alpha WebP. The desktop hill strip
  is 1600 px wide. The original landscape rain and some foliage are embedded in
  their plates. Extra rainfall, ripples and foreground leaves render independently.
- The Malayalam title uses the local Malayalam subset of
  [Chilanka v23](https://fonts.googleapis.com/css2?family=Chilanka) with its
  [SIL license](https://github.com/google/fonts/blob/main/ofl/chilanka/OFL.txt).
  The English text reuses YUGMA's existing licensed Cormorant Garamond Italic.
  The names come from the shared Zod couple schema.

## Motion

The stage moves through sealed, opening and open states. A small Canvas rig
turns the folded umbrella, expands its articulated panels and carries them
into the canopy overhead. The same clock drives the landscape and typography
handoff. Rain falls independently of that timing. The opened scene uses native
scrolling, and the canvas stops its ambient loop when offscreen or in a hidden
tab. Reduced motion skips the choreography and pauses ambient effects. The skip
control is available before and during the opening.

The supplied couple cutout softens at large desktop and high-density sizes.
The approved portrait landscape is cropped on wide screens and supplemented
by the separate distant-hills strip. The review boards remain the visual
authority for this prototype.
