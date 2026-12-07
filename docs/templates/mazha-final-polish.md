# Mazha final polish

The approved opening, artwork, Malayalam title and chapter order are
preserved. Details and directions use upright Cormorant Garamond. The formal
date separates the weekday from the date while retaining the invitation
timezone and complete accessible date label. Desktop sections keep their
existing layout and use tighter spacing and larger supporting type.

The venue and farewell reuse a 743 × 373 WebP crop of the approved
`hero-backwater-landscape.png` (source coordinates 94, 1028, 837, 1401).
The crop contains the water surface. The existing boats, palm silhouettes,
foliage, and incoming rain artwork are preserved. The rippled reflection
and contact wake move with the hull. The farewell uses the existing
`closingNote` field, labeled **Farewell message** in Mazha Studio, and its
type reveal runs once as the section comes into view.

## Soundtrack status

The public demo uses the original 24-second **Monsoon Study** cue. Its AAC
was reproduced byte-for-byte from the original sine-tone and filtered-noise
synthesis script with no imported recordings or third-party samples. The
public soundtrack is scoped to the fictional sample. Customer invitation
soundtrack delivery remains subject to separate release approval. A Kerala-themed
commercial library was screened, and its public terms exclude redistribution
of raw audio. Its documentation did not establish licensing for YUGMA’s
browser-delivered customer templates. [iReelz license terms](https://ireelz.com/music-license)

The existing player starts from the umbrella gesture or explicit Play.
Mazha’s guest preview stores only the pause and mute booleans on the browser
origin. Skip remains silent. A rejected gesture leaves manual playback
available. Studio continues to use the canonical music-enabled preference
and an editor-session playhead. Studio and guest preferences are independent.
Production soundtrack delivery, checkout, publishing and persisted RSVP
remain subject to the existing release gates.

## Private soundtrack review

For an owner-authorized review, supply an absolute path to a local AAC M4A
through the server-only variable `YUGMA_MAZHA_REVIEW_AUDIO`. Start the
preview bound to `127.0.0.1`; a local production build also requires
`YUGMA_MAZHA_PREVIEW=1`. Keep the conversion and any recordings containing
it outside the repository and hosted asset storage. The route remains
disabled on Vercel, rejects non-loopback hosts and serves the original
Monsoon Study fixture when no override is configured.

The supplied _Onakka Munthiri_ file is a 29.64-second stereo MP3 excerpt.
It is private review material pending rights clearance for browser delivery
and looping on customer invitation pages. The local preview conversion
uses AAC-LC, 5 dB attenuation and short edge fades to soften the loop.
The shared player adds its existing 1.5-second fade-in on supported
browsers. The clip is edited for a soft musical restart, with no claim of
a beat-matched or production-ready loop.

## Ceremony editing

Mazha renders ceremonies in the order saved in Studio. A selected main
ceremony drives the formal date, venue and countdown. If it is removed,
the wedding motif is preferred, then the earliest start instant. Each
event retains its own motif, date, venue and directions when moved.
Custom ceremonies default to the existing botanical sprig and can opt
out of artwork. An empty itinerary can be saved in an incomplete draft.
The canonical invitation schema requires at least one complete ceremony
to render a guest preview.
