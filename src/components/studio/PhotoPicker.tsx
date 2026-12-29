import { useId, type ComponentPropsWithRef } from "react";
import {
  MAX_ORIGINAL_PHOTO_MB,
  MAX_ORIGINAL_PHOTO_MEGAPIXELS,
  IMAGE_TYPES,
} from "@/lib/media/contract";
export function PhotoPicker({
  limit,
  children,
  ...props
}: Omit<ComponentPropsWithRef<"input">, "multiple"> & { limit?: number }) {
  const id = useId();
  return (
    <span className="studio-picker">
      {children}
      <input
        {...props}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        aria-describedby={[id, props["aria-describedby"]]
          .filter(Boolean)
          .join(" ")}
      />
      <span id={id} aria-hidden="true" className="studio-limits">
        JPEG, PNG, WebP · {limit ? limit / 1024 / 1024 : MAX_ORIGINAL_PHOTO_MB}{" "}
        MB · {MAX_ORIGINAL_PHOTO_MEGAPIXELS} MP max
      </span>
    </span>
  );
}
