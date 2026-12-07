# Mazha Phase 2

The complete fictional invitation is available at `/dev/mazha` in local development.
For production-mode review, build and start on loopback with
`YUGMA_MAZHA_PREVIEW=1 npm run start -- --hostname 127.0.0.1 --port 3520`.
The private Studio renderer uses the same canonical `Invitation` as the demo and
starts with the umbrella open. The storefront now links to the watermarked
`/demo/mazha` sample, which plays the original Monsoon Study cue after the umbrella
opens and has no price or editing action.
Private Studio, checkout, public customer invitations and persisted RSVP
retain their existing eligibility rules. The storefront cover is a still
from the revealed mobile hero with the approved illustration and live
Chilanka title. The full interactive demo retains the YUGMA watermark.

## Studio data

- The shared couple, hosts, welcome and closing notes edit the names, family
  acknowledgements and copy. The optional `mazha` block adds the formal heading,
  blessing and selected main event. Existing drafts require no JSON backfill.
- Each event retains the canonical ID, date, time, optional end, venue and maps
  fields. Shared Studio date validation handles the invitation timezone. The
  selected event drives the formal date, primary venue and countdown.
- The canonical `coverImage` is the optional venue photograph in Mazha. The
  canonical `gallery` stores independent private photo references with alt
  text, captions and focal controls. Studio exposes up to five gallery entries.
  The shared media reservation ceiling is twelve verified assets per draft.
- The fictional photography is reused from the existing Scribbled sample. It
  lives in the local demo fixture and is excluded from draft and publication
  data. The shared music preference remains in the schema for a future
  approved customer invitation track.

## Private draft provisioning

`20261203223000_mazha_private_drafts.sql` adds the template as ineligible by
default and validates each gallery attachment against the same draft and owner
during the versioned write. It retains the existing reservation RPC, asset
normalization, media delivery and authorization. The existing role grants and
RLS remain unchanged. Run the migration suite against a disposable database,
then mark only the Mazha template draft-eligible in that database for local
authenticated review. The `/create/mazha` page uses the standard Studio login.
Keep the local review flag unset in ordinary production.

The shared RSVP contract and request transport power the inline form. The
local demo and draft use a rehearsal that never submits a response. The native
endpoint still requires an eligible Test Mode publication. Mazha publication
and persisted Mazha RSVP remain gated. Public projection of uploaded Mazha
photos is a separate release prerequisite.

## Artwork and typography

The [Phase 1 notes](./mazha-phase-1.md) cover the opening assets and the [asset
manifest](./mazha-phase-2-assets.json) covers the additional ceremony, foliage
and canoe exports. The supplied archive and local approval boards did not
contain a larger standalone copy of the exact approved couple artwork. Its
270 × 189 PNG is carried forward byte-for-byte. Wide and high-density displays
show the source’s limited resolution.

The selected treatment keeps the authentic Chilanka glyphs, raises the visual
scale by approximately half, and uses pure white with no text shadow.
