import { photoScale } from "@/lib/photo-framing";
import type { CSSProperties } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export type ScribbledPhoto = CoverPhotoSource & {
  caption?: string;
  zoom?: number;
};

export const photoZoom = { fit: 100, framing: 115, max: 250 } as const;

export function photoFraming({
  focalPosition,
  zoom = focalPosition?.zoom ?? 1,
}: ScribbledPhoto): CSSProperties {
  const { x, y } = focalPosition ?? { x: 0.5, y: 0.5 };
  const position = x * 100 + "% " + y * 100 + "%";
  return {
    objectPosition: position,
    transformOrigin: position,
    ...photoScale(focalPosition, zoom),
  };
}
