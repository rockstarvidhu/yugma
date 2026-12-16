import type { StorefrontTemplate } from "./storefront-listing";
import type { ComponentType, RefObject } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type {
  entreNousPhotoSlots,
  scribbledPhotoSlots,
  VaathilInvitation,
} from "@/lib/invitation-schema";
import type { Invitation } from "@/types/invitation";

export type PublishedScrapbookPhotos = Partial<
  Record<
    (typeof scribbledPhotoSlots)[number] | (typeof entreNousPhotoSlots)[number],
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
  gestureSoundtrack?: TemplateSoundtrack["src"];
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

export type VaathilTemplateProps = Pick<
  InvitationTemplateProps,
  "privateDraftId" | "publishedCover" | "embedded" | "liveRsvpSlug"
> & { invitation: VaathilInvitation };

export type TemplateDefinition = {
  readonly id: string;
  readonly listing?: StorefrontTemplate;
  readonly draftOnlyName?: string;
  readonly defaultSoundtrack?: TemplateSoundtrack;
} & (
  | {
      readonly format?: undefined;
      readonly Component: ComponentType<InvitationTemplateProps>;
    }
  | {
      readonly format: "housewarming";
      readonly Component: ComponentType<VaathilTemplateProps>;
    }
);
