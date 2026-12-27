"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { photoFraming } from "../scribbled-with-love/photo-framing";
export function LongWayFrame({
  programme,
  photos,
}: {
  programme?: string;
  photos: CoverPhotoSource[];
}) {
  const [mount, setMount] = useState<HTMLElement | null>(null);
  return (
    <>
      <iframe
        title="The Long Way wedding invitation"
        data-programme={programme}
        src={"/the-long-way/index.html" + (programme ? "?embedded=1" : "")}
        onLoad={(e) =>
          setMount(
            e.currentTarget.contentDocument?.getElementById(
              "couple-portrait",
            ) ?? null,
          )
        }
        style={{ width: "100%", height: "100dvh", border: 0, display: "block" }}
      />
      {mount &&
        photos.length > 0 &&
        createPortal(
          <section aria-label="Our photographs">
            {photos.map((photo) => (
              <div className="gallery" key={photo.src}>
                <div className="couple-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    style={photoFraming(photo)}
                  />
                </div>
              </div>
            ))}
          </section>,
          mount,
        )}
    </>
  );
}
