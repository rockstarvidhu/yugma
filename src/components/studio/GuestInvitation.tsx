"use client";

import { Encore } from "@/templates/encore/Encore";
import type { GuestPreviewData } from "./guest-preview-data";

export function GuestInvitation({
  design,
  invitation,
  full = false,
}: Pick<GuestPreviewData, "design" | "invitation"> & {
  full?: boolean;
}) {
  return (
    <Encore
      invitation={invitation}
      photos={design.photos}
      showPhotoSlots={design.showPhotoSlots}
      embedded={!full}
    />
  );
}
