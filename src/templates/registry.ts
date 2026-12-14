import {
  baptismSoundtrack,
  BAPTISM_ASSETS,
  BAPTISM_ID,
  BAPTISM_NAME,
} from "./baptism/content";
import { Baptism } from "./baptism/Baptism";
import { NoorInvitation } from "./noor/NoorInvitation";
import { noorListing } from "./noor/listing";
import { noorReviewSoundtrack } from "./noor/content";
import { MAZHA_ID, mazhaReviewSoundtrack } from "./mazha/content";
import { MazhaInvitation } from "./mazha/MazhaInvitation";
import { mazhaListing } from "./mazha/listing";
import { scribbledListing } from "./scribbled-with-love/listing";
import { ScribbledWithLove } from "./scribbled-with-love/ScribbledWithLove";
import { VOW_IN_VELVET_ID } from "./vow-in-velvet/content";
import { photoboothListing } from "./vow-in-velvet/listing";
import { VowInVelvet } from "./vow-in-velvet/VowInVelvet";
import { THE_TERRACE_ID, terraceSoundtrack } from "./the-terrace/content";
import { terraceListing } from "./the-terrace/listing";
import { TerraceInvitation } from "./the-terrace/TerraceInvitation";
import {
  TEMPLE_ID,
  TEMPLE_SOUNDTRACK,
  templeListing,
} from "./temple-vows/content";
import { TempleInvitation } from "./temple-vows/TempleInvitation";
import {
  NAYANAKAVYA_ID,
  entreNousListing,
  entreNousSoundtrack,
} from "./entre-nous/content";
import { EntreNousInvitation } from "./entre-nous/EntreNousInvitation";
import type { TemplateDefinition } from "./types";

export function createTemplateRegistry(
  definitions: readonly TemplateDefinition[],
) {
  const templates = new Map<string, TemplateDefinition>();
  for (const definition of definitions) {
    if (!definition.id.trim() || definition.id !== definition.id.trim())
      throw new Error("Template IDs must be non-empty and trimmed.");
    if (templates.has(definition.id))
      throw new Error(`Duplicate template ID: ${definition.id}`);
    templates.set(definition.id, Object.freeze({ ...definition }));
  }
  return {
    list: () => Array.from(templates.values()),
    get: (id: string) => templates.get(id),
  };
}

export const templateRegistry = createTemplateRegistry([
  {
    id: BAPTISM_ID,
    Component: Baptism,
    defaultSoundtrack: baptismSoundtrack,
    listing: {
      templateId: BAPTISM_ID,
      name: BAPTISM_NAME,
      description:
        "A baptism keepsake with turning pages, family portraits and a live countdown.",
      features: [
        ["Photo book", "Baby portrait and family album"],
        ["Ceremony", "Countdown and directions"],
      ],
      paletteLabel: "Ivory linen and antique gold",
      demoUrl: "/demo/baptism",
      personalizeUrl: "/demo/baptism?personalize=1#preview-editor",
      preview: {
        src: BAPTISM_ASSETS + "/storefront-cover.webp",
        alt: "Heaven's Petal opening cover with ivory lilies and gold lettering",
        width: 950,
        height: 1155,
      },
      availability: "demo-available",
      price: { currency: "INR", billing: "one-time" },
    },
  },
  {
    id: "noor",
    Component: NoorInvitation,
    listing: noorListing,
    defaultSoundtrack: noorReviewSoundtrack,
  },
  {
    id: "scribbled-with-love",
    Component: ScribbledWithLove,
    listing: scribbledListing,
    defaultSoundtrack: { src: "/dev/invitation-audio", localReview: true },
  },
  {
    id: VOW_IN_VELVET_ID,
    Component: VowInVelvet,
    listing: photoboothListing,
  },
  {
    id: THE_TERRACE_ID,
    Component: TerraceInvitation,
    listing: terraceListing,
    defaultSoundtrack: terraceSoundtrack,
  },
  {
    id: TEMPLE_ID,
    Component: TempleInvitation,
    listing: templeListing,
    defaultSoundtrack: { src: TEMPLE_SOUNDTRACK, startOn: "open" },
  },
  {
    id: NAYANAKAVYA_ID,
    Component: EntreNousInvitation,
    listing: entreNousListing,
    defaultSoundtrack: entreNousSoundtrack,
  },
  {
    id: MAZHA_ID,
    Component: MazhaInvitation,
    listing: mazhaListing,
    defaultSoundtrack: mazhaReviewSoundtrack,
  },
]);
