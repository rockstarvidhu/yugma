"use client";

import { photoScale } from "@/lib/photo-framing";
import Image from "next/image";
import { useRef, useState } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type { TERRACE_GALLERY_SLOTS } from "./content";

export type GalleryPhoto = {
  slot: (typeof TERRACE_GALLERY_SLOTS)[number];
  photo?: CoverPhotoSource & { caption?: string };
  fallback?: CoverPhotoSource;
};

export function TerracePhoto({
  photo,
  fallback,
  preview = false,
  eager = false,
  sizes = "(max-width: 840px) 44vw, 365px",
}: Pick<GalleryPhoto, "photo" | "fallback"> & {
  preview?: boolean;
  eager?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const customPhoto = photo && photo.src !== failed ? photo : undefined;
  const image = customPhoto ?? fallback;
  if (!image) return null;
  const { focalPosition } = image;
  if (image.src === failed) return null;

  return (
    <Image
      key={image.src}
      src={image.src}
      alt={image.alt}
      fill
      sizes={preview ? "(max-width: 680px) 92vw, 65rem" : sizes}
      unoptimized={Boolean(customPhoto)}
      loading={eager || preview ? "eager" : "lazy"}
      style={{
        ...photoScale(!preview ? focalPosition : undefined),
        objectPosition:
          !preview && focalPosition
            ? `${100 * focalPosition.x}% ${100 * focalPosition.y}%`
            : undefined,
      }}
      onError={() => setFailed(image.src)}
    />
  );
}

export function TerraceAlbum({ photos }: { photos: GalleryPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<GalleryPhoto>();

  return (
    <>
      <div className="terrace-gallery">
        {photos.map((item, index) =>
          item.photo || item.fallback ? (
            <button
              key={item.slot}
              type="button"
              className="terrace-gallery-photo"
              aria-haspopup="dialog"
              aria-label={`View photo — ${(item.photo ?? item.fallback)?.alt}`}
              onClick={() => {
                setSelected(item);
                dialog.current?.showModal();
              }}
            >
              <TerracePhoto
                {...item}
                sizes={
                  index === 2 ? "(max-width: 840px) 88vw, 736px" : undefined
                }
              />
            </button>
          ) : (
            <span
              key={item.slot}
              className="terrace-gallery-photo"
              aria-hidden="true"
            />
          ),
        )}
      </div>
      <dialog
        ref={dialog}
        className="terrace-photo-dialog"
        aria-label="Photo preview"
        onClose={() => setSelected(undefined)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="terrace-photo-view">
          <button
            className="terrace-photo-close"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Close photo
          </button>
          {selected && (
            <>
              <TerracePhoto key={selected.slot} {...selected} preview />
              {selected.photo?.caption && (
                <p className="terrace-photo-caption" dir="auto">
                  {selected.photo.caption}
                </p>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
