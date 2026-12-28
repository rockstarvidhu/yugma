import type { StorefrontTemplate } from "./storefront-listing";
import type { ComponentType, RefObject } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type {
  entreNousPhotoSlots,
  kalyaniPhotoSlots,
} from "@/lib/invitation-schema";
import type { Invitation } from "@/types/invitation";

export type PublishedScrapbookPhotos = Partial<
  Record<
    | "issueVenue"
    | (typeof kalyaniPhotoSlots)[number]
    | (typeof entreNousPhotoSlots)[number],
    CoverPhotoSource & { caption?: string }
  >
>;

export type InvitationTemplateProps = {
  invitation: Invitation;
  trustedImageOrigin?: string;
  privateDraftId?: string;
  publishedCover?: CoverPhotoSource;
  publishedPhotos?: PublishedScrapbookPhotos;
  publishedGallery?: import("@/lib/invitation-schema").InvitationImage[];
  embedded?: boolean;
  liveRsvpSlug?: string;
  productionRsvp?: boolean;
  gestureSoundtrack?:
    | TemplateSoundtrack["src"]
    | `/api/drafts/${string}/music/${string}`
    | `/i/${string}/music`;
  musicPosition?: RefObject<number>;
};
export type TemplateSoundtrack = (
  | {
      readonly src: `/media/soundtracks/${string}`;
      readonly localReview?: false;
    }
  | {
      readonly src:
        "/dev/invitation-audio" | "/dev/mazha-audio" | "/dev/noor-audio";
      readonly localReview: true;
    }
) & { readonly startOn?: "open" | "manual" };

export type TemplateDefinition = {
  readonly id: string;
  readonly listing?: StorefrontTemplate;
  readonly draftOnlyName?: string;
  readonly defaultSoundtrack?: TemplateSoundtrack;
  readonly Component: ComponentType<InvitationTemplateProps>;
};
