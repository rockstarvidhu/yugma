"use client";

import { photoScale } from "@/lib/photo-framing";
import { useRef, useState } from "react";
import type { InvitationImage } from "@/lib/invitation-schema";

export function NoorPhoto({
  photo,
  priority = false,
}: {
  photo: InvitationImage;
  priority?: boolean;
}) {
  const focal = photo.focalPosition;
  // Browser-direct images preserve the authenticated draft media route.
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photo.src}
      alt={photo.alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      style={{
        ...photoScale(focal),
        objectPosition: focal
          ? `${focal.x * 100}% ${focal.y * 100}%`
          : undefined,
      }}
    />
  );
  return priority ? image : <span className="nr-photo-frame">{image}</span>;
}

export function NoorGallery({
  photos,
  sample = false,
}: {
  photos: InvitationImage[];
  sample?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const selected = index === null ? undefined : photos[index];
  if (!photos.length) return null;
  function move(step: number) {
    setIndex((i) => ((i ?? 0) + step + photos.length) % photos.length);
  }
  return (
    <section
      className="nr-scene nr-dark nr-gallery"
      aria-labelledby="nr-memories"
    >
      <header className="nr-gallery-heading">
        <span className="nr-rule" aria-hidden="true">
          ۞
        </span>
        <h2 id="nr-memories">
          <span lang="ar" dir="rtl">
            ذكرياتنا
          </span>
          <em>Our memories.</em>
        </h2>
        {sample && (
          <p className="nr-photo-credit">Fictional sample photographs</p>
        )}
      </header>
      <div className="nr-album">
        {photos.map((photo, i) => (
          <a
            key={photo.src + "-" + i}
            href={photo.src}
            className="nr-sweep"
            data-landscape={(photo.position ?? i) % 2 === 1}
            data-first={i === 0}
            aria-label={`Open photograph ${(photo.position ?? i) + 1}: ${photo.alt}`}
            onClick={(event) => {
              if (
                !dialog.current?.showModal ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              trigger.current = event.currentTarget;
              setIndex(i);
              dialog.current?.showModal();
            }}
          >
            <NoorPhoto photo={photo} />
          </a>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Photograph viewer"
        className="nr-viewer"
        onClose={() => {
          setIndex(null);
          trigger.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            move(1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            move(-1);
          }
        }}
      >
        <button
          className="nr-close"
          onClick={() => dialog.current?.close()}
          aria-label="Close photograph"
        >
          ×
        </button>
        {selected && <NoorPhoto photo={selected} priority />}
        <p>{selected?.caption ?? selected?.alt}</p>
        {photos.length > 1 && (
          <div>
            <button aria-label="Previous photograph" onClick={() => move(-1)}>
              ←
            </button>
            <span aria-live="polite">
              {(index ?? 0) + 1} / {photos.length}
            </span>
            <button aria-label="Next photograph" onClick={() => move(1)}>
              →
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
