"use client";

import { photoScale } from "@/lib/photo-framing";
import Image from "next/image";
import { useRef, useState } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import type { PHOTOBOOTH_SLOTS } from "./content";

export type StripPhoto = {
  slot: (typeof PHOTOBOOTH_SLOTS)[number];
  photo?: CoverPhotoSource;
  fallback: CoverPhotoSource;
};

export function PhotoboothPhoto({
  photo,
  fallback,
  preview = false,
  album = false,
  eager = false,
}: StripPhoto & { preview?: boolean; album?: boolean; eager?: boolean }) {
  const [failed, setFailed] = useState<string>();
  const customPhoto = photo && photo.src !== failed ? photo : undefined;
  const image = customPhoto ?? fallback;
  const { focalPosition } = image;
  if (image.src === failed) return null;

  return (
    <Image
      key={image.src}
      src={image.src}
      alt={image.alt}
      fill
      sizes={
        preview
          ? "(max-width: 680px) 92vw, 65rem"
          : album
            ? "(max-width: 950px) 90vw, 864px"
            : "(max-width: 540px) 36vw, 220px"
      }
      unoptimized={Boolean(customPhoto)}
      loading={eager || preview ? "eager" : "lazy"}
      style={{
        ...photoScale(!preview ? focalPosition : undefined),
        objectPosition:
          !preview && focalPosition
            ? `${100 * focalPosition.x}% ${100 * focalPosition.y}%`
            : "center",
      }}
      onError={() => setFailed(image.src)}
    />
  );
}

export function PhotoboothAlbum({ photos }: { photos: StripPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<StripPhoto>();

  return (
    <>
      <div className="bp-gallery">
        {photos.map((item) => (
          <button
            key={item.slot}
            type="button"
            className="bp-gallery-photo"
            aria-haspopup="dialog"
            aria-label={`View photo — ${(item.photo ?? item.fallback).alt}`}
            onClick={() => {
              setSelected(item);
              dialog.current?.showModal();
            }}
          >
            <PhotoboothPhoto {...item} album />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="bp-photo-dialog"
        aria-label="Photo preview"
        onClose={() => setSelected(undefined)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="bp-photo-view">
          <button
            className="bp-photo-close"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            Close photo
          </button>
          {selected && (
            <PhotoboothPhoto key={selected.slot} {...selected} preview />
          )}
        </div>
      </dialog>
    </>
  );
}
