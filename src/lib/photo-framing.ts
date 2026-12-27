import type { CSSProperties } from "react";
import type { FocalPosition } from "./invitation-schema";

// Clip the scaled pixels back to the original frame, even on unmasked stationery.
export function photoScale(
  focus?: FocalPosition,
  zoom = focus?.zoom ?? 1,
): CSSProperties {
  if (zoom === 1) return {};
  const { x, y } = focus ?? { x: 0.5, y: 0.5 };
  const inset = 100 * (1 - 1 / zoom);
  const crop =
    "inset(" + [y, 1 - x, 1 - y, x].map((v) => v * inset + "%").join(" ") + ")";
  // Modern browsers crop the source pixels without transforming the image box.
  // The fallback clips the scaled content to exactly the same fixed rectangle.
  return {
    objectViewBox: crop,
    scale: "var(--yugma-frame-scale, " + zoom + ")",
    transformOrigin: x * 100 + "% " + y * 100 + "%",
    clipPath: "var(--yugma-frame-clip, " + crop + ")",
  };
}

// Motion controllers only need to restart when content or photo sources change.
export function sceneKey(value: unknown) {
  return JSON.stringify(value, (key, item) =>
    key === "focalPosition" ? undefined : item,
  );
}
