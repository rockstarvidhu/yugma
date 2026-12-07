# Mazha Phase 3

The production-mode preview uses `/dev/mazha` with
`YUGMA_MAZHA_PREVIEW=1` on loopback. Phase 3 retains the Phase 2 artwork,
sections and invitation model.

## Motion

- The hero uses native scrolling. Canopy, landscape, original couple,
  foreground leaves and paper edge have independent travel.
- Formal stationery text uses an entrance sequence that finishes on its own.
  The date has an upright serif and a distinct line beneath the names.
- Each ceremony reveals its own motif and details. The desktop Festivities
  heading is sticky only within its itinerary and only at sufficient viewport
  height. The turns of the reception lanterns are independent.
- The canoe hull, reflection and shadow move together. Water rings drift on
  separate timings. Gallery prints settle once into the existing asymmetry.
- The countdown has two independently moving rain layers, fixed-width numeral
  columns and a separate floating leaf. The closing canoe continues the water
  motion beneath the redesigned RSVP form.
- Viewport observers pause ambient effects offscreen and preserve one-time
  entrances on revisits. Hidden tabs pause motion. Reduced motion leaves all
  content readable and preserves native scrolling.

The selected upright webfont is **Cormorant Garamond Roman**, Latin subset,
weight 500. It is covered by the existing [SIL Open Font License](../../public/invitations/scribbled-with-love/fonts/Cormorant-Garamond-OFL.txt).
[Google Fonts source](https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500&display=swap).

## Preview music

`public/media/soundtracks/mazha-monsoon-study.m4a` is an original 24-second synthetic preview
cue. It uses plucked sine-based tones and filtered noise with no recordings,
samples, or third-party compositions. The file is mono AAC at 44.1 kHz, 246,256
bytes, and has SHA-256
`ec34a2bcf1c69a162d107c266885cb3dbc52ef390e7684dd065e8e1f9f7e71bc`.
This original cue is approved for public demo use only.

The shared invitation player holds one looping audio element. A trusted
umbrella activation invokes playback in the same event. The visible button
becomes available once the hero opens. Skip and Studio’s already-open preview
leave music silent until the guest chooses Play. A browser-policy rejection
also leaves the manual control available. Intentional pause survives
navigation within the invitation. Studio saves the existing music-enabled
preference and keeps the playhead in the current editor session when a
private preview is closed and reopened.

The public sample serves this cue as a static audio asset. The local-gated
audio route supports byte ranges and may override the cue with a private
review file, which is unavailable on Vercel. Mazha remains
draft-only, and the native RSVP endpoint still requires an authorized Test
Mode publication. Demo and private previews offer a rehearsal.
