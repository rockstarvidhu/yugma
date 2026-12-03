import type { StorefrontTemplate } from "./storefront-listing";
import type { ComponentType } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type { scribbledPhotoSlots } from "@/lib/invitation-schema";
import type { Invitation } from "@/types/invitation";

export type PublishedScrapbookPhotos = Partial<
  Record<
    (typeof scribbledPhotoSlots)[number],
    CoverPhotoSource & { caption?: string }
  >
>;

export type InvitationTemplateProps = {
  invitation: Invitation;
  trustedImageOrigin?: string;
  privateDraftId?: string;
  publishedCover?: CoverPhotoSource;
  publishedPhotos?: PublishedScrapbookPhotos;
  embedded?: boolean;
  liveRsvpSlug?: string;
};
export type TemplateSoundtrack = (
  | {
      readonly src: `/media/soundtracks/${string}`;
      readonly localReview?: false;
    }
  | { readonly src: "/dev/invitation-audio"; readonly localReview: true }
) & { readonly startOn?: "open" };

export type TemplateDefinition = {
  readonly id: string;
  readonly listing?: StorefrontTemplate;
  readonly draftOnlyName?: string;
  readonly defaultSoundtrack?: TemplateSoundtrack;
  readonly Component: ComponentType<InvitationTemplateProps>;
};
