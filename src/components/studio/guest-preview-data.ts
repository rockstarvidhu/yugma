import type { Invitation } from "@/lib/invitation-schema";
import type { EncorePhotos } from "@/templates/encore/Encore";

export const guestPreviewReady = "yugma:guest-preview-ready";
export const guestPreviewUpdate = "yugma:guest-preview-update";

export type GuestPreviewDesign = {
  template: "encore";
  photos: EncorePhotos;
  showPhotoSlots: boolean;
};

export type GuestPreviewData = {
  design: GuestPreviewDesign;
  invitation: Invitation;
  section: string;
  scene?: string;
  navigation: number;
};
