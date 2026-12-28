import { guestTracks } from "./guest-tracks";
import { kalyaniListing } from "./encore/sample";
import { gazetteListing } from "./wedding-gazette/content";
import { hoursListing, hoursMusic } from "./after-hours/content";
import { skyListing, skyMusic } from "./under-the-same-sky/content";
import { issueListing } from "./wedding-issue/content";
import { sheetListing } from "./contact-sheet/content";
import { albumListing } from "./all-of-us/content";
import { longWayListing } from "./the-long-way/LongWay";
import { baptismSoundtrack, BAPTISM_ID } from "./baptism/content";
import { baptismListing } from "./baptism/listing";
import { noorListing } from "./noor/listing";
import { MAZHA_ID } from "./mazha/content";
import { mazhaListing } from "./mazha/listing";
import { scribbledListing } from "./scribbled-with-love/listing";
import { VOW_IN_VELVET_ID } from "./vow-in-velvet/content";
import { photoboothListing } from "./vow-in-velvet/listing";
import { THE_TERRACE_ID, terraceSoundtrack } from "./the-terrace/content";
import { terraceListing } from "./the-terrace/listing";
import {
  TEMPLE_ID,
  TEMPLE_SOUNDTRACK,
  templeListing,
} from "./temple-vows/content";
import {
  NAYANAKAVYA_ID,
  entreNousListing,
  entreNousSoundtrack,
} from "./entre-nous/content";
import type { TemplateDefinition } from "./types";

// Storefront routes only need metadata. Keep invitation renderers and their CSS out of these bundles.
export const catalogueDefinitions = [
  {
    id: "noor",
    listing: noorListing,
    defaultSoundtrack: { src: guestTracks.noor, startOn: "open" },
  },
  {
    id: "scribbled-with-love",
    listing: scribbledListing,
    defaultSoundtrack: {
      src: guestTracks["scribbled-with-love"],
      startOn: "open",
    },
  },
  {
    id: VOW_IN_VELVET_ID,
    listing: photoboothListing,
    defaultSoundtrack: { src: guestTracks["vow-in-velvet"], startOn: "open" },
  },
  {
    id: THE_TERRACE_ID,
    listing: terraceListing,
    defaultSoundtrack: terraceSoundtrack,
  },
  {
    id: TEMPLE_ID,
    listing: templeListing,
    defaultSoundtrack: { src: TEMPLE_SOUNDTRACK, startOn: "open" },
  },
  {
    id: NAYANAKAVYA_ID,
    listing: entreNousListing,
    defaultSoundtrack: entreNousSoundtrack,
  },
  {
    id: MAZHA_ID,
    listing: mazhaListing,
    defaultSoundtrack: { src: guestTracks.mazha, startOn: "open" },
  },
  {
    id: BAPTISM_ID,
    listing: baptismListing,
    defaultSoundtrack: baptismSoundtrack,
  },
  {
    id: longWayListing.templateId,
    listing: longWayListing,
    defaultSoundtrack: { src: guestTracks["the-long-way"], startOn: "open" },
  },
  {
    id: "all-of-us",
    listing: albumListing,
    defaultSoundtrack: { src: guestTracks["all-of-us"], startOn: "open" },
  },
  {
    id: "after-hours",
    listing: hoursListing,
    defaultSoundtrack: { src: hoursMusic, startOn: "open" },
  },
  {
    id: "under-the-same-sky",
    listing: skyListing,
    defaultSoundtrack: { src: skyMusic, startOn: "open" },
  },
  {
    id: "wedding-issue",
    listing: issueListing,
    defaultSoundtrack: { src: guestTracks["wedding-issue"], startOn: "open" },
  },
  {
    id: "contact-sheet",
    listing: sheetListing,
    defaultSoundtrack: { src: guestTracks["contact-sheet"], startOn: "open" },
  },
  {
    id: "wedding-gazette",
    listing: gazetteListing,
    defaultSoundtrack: { src: guestTracks["wedding-gazette"], startOn: "open" },
  },
  {
    id: "kalyani",
    listing: kalyaniListing,
    defaultSoundtrack: { src: guestTracks.kalyani, startOn: "open" },
  },
] as const satisfies readonly Omit<TemplateDefinition, "Component">[];

const byId = new Map<string, Omit<TemplateDefinition, "Component">>(
  // Keep the renderer available for previously saved drafts only.
  catalogueDefinitions
    .filter((entry) => entry.id !== BAPTISM_ID)
    .map((entry) => [entry.id, entry]),
);
export const catalogueRegistry = {
  list: () => Array.from(byId.values()),
  get: (id: string) => byId.get(id),
};
