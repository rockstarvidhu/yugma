"use client";

import Image from "next/image";
import { createContext, useEffect, useRef, useState } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { scribbledPhotoSlots } from "@/lib/invitation-schema";

export const art = "/invitations/scribbled-with-love";
export const slots = ["cover", ...scribbledPhotoSlots] as const;
export type Slot = (typeof slots)[number];
export type LocalPhotos = Partial<Record<Slot, CoverPhotoSource | null>>;
export const ScribbledPreviewContext = createContext<{
  photos: LocalPhotos;
  rehearseRsvp: boolean;
} | null>(null);

export function Doodle({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`swl-doodle ${className ?? ""}`}
      style={{ backgroundImage: `url(${art}/svg/${name}.svg)` }}
    />
  );
}

export function Thread({ kind = "flow" }: { kind?: "flow" | "heart" }) {
  const ref = useRef<SVGSVGElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      observer.disconnect();
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <svg
      ref={ref}
      aria-hidden="true"
      className={`swl-thread ${seen ? "swl-thread-seen" : ""}`}
      viewBox="0 0 400 90"
      preserveAspectRatio="none"
    >
      <path
        pathLength="1"
        d={
          kind === "heart"
            ? "M0 40 C60 65 96 84 153 61 C199 43 200 10 178 17 C154 24 181 67 218 62 C282 53 318 4 400 40"
            : "M0 40 C67 72 111 80 196 43 S325 4 400 40"
        }
      />
    </svg>
  );
}

export function Polaroid({
  photo,
  caption,
  slot,
  priority = false,
  placeholder = false,
}: {
  photo?: CoverPhotoSource;
  caption?: string;
  slot: string;
  priority?: boolean;
  placeholder?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  if (!photo && !placeholder) return null;
  const showPhoto = photo && failed !== photo.src;
  return (
    <figure className={`swl-photo swl-photo-${slot}`}>
      <Doodle name="washi-tape" className="swl-tape" />
      <div className="swl-photo-crop">
        {showPhoto ? (
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(max-width: 600px) 85vw, (max-width: 1000px) 50vw, 550px"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            unoptimized={
              photo.src.startsWith("blob:") ||
              photo.src.startsWith("/api/") ||
              photo.src.startsWith("/i/")
            }
            style={{
              objectPosition: photo.focalPosition
                ? `${photo.focalPosition.x * 100}% ${photo.focalPosition.y * 100}%`
                : undefined,
            }}
            onError={() => setFailed(photo.src)}
          />
        ) : (
          <span className="swl-photo-placeholder">
            <Doodle name="camera" />
            {photo ? "Photo unavailable" : "Photo placeholder"}
          </span>
        )}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
