"use client";

import Image from "next/image";
import { createContext, useId, useState } from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { scribbledPhotoSlots } from "@/lib/invitation-schema";
import { eventTraces } from "./event-traces";
import { ornamentPaths } from "./ornament-paths";

export const art = "/invitations/scribbled-with-love";
export const slots = ["cover", ...scribbledPhotoSlots] as const;
export type Slot = (typeof slots)[number];
export type LocalPhotos = Partial<
  Record<Slot, (CoverPhotoSource & { caption?: string }) | null>
>;
export const ScribbledPreviewContext = createContext<{
  photos: LocalPhotos;
  rehearseRsvp: boolean;
  showPhotoSlots?: boolean;
  skipOpening?: boolean;
} | null>(null);

const artwork: Record<string, string> = {
  leaf: "ink/leaf.png",
  music: "ink/notes.png",
  rings: "ink/rings.png",
  camera: "ink/camera.png",
  flowers: "ink/flowers.png",
  heart: "ink/heart-small.png",
  "brush-sage": "brushes/sage-wash.png",
  "brush-rose": "brushes/rose-wash.png",
  "brush-ochre": "brushes/ochre-wash.png",
  "washi-tape": "tape/washi-01.png",
  "tape-2": "tape/washi-02.png",
  "tape-3": "tape/washi-03.png",
  burst: "svg/burst.svg",
};
export function Doodle({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const maskId = useId();
  const eventArt = Object.hasOwn(eventTraces, name);
  const trace = eventArt
    ? eventTraces[name as keyof typeof eventTraces]
    : ornamentPaths[name];
  const source = eventArt
    ? `${art}/v3/events/${name.slice(6)}.png`
    : `${art}/${artwork[name] ? `v2/${artwork[name]}` : `svg/${name}.svg`}`;
  if (trace) {
    const [, , width, height] = trace.viewBox.split(" ").map(Number);
    return (
      <span aria-hidden="true" className={`swl-doodle ${className ?? ""}`}>
        <svg viewBox={trace.viewBox} className="swl-raster-ink">
          <defs>
            <mask
              id={maskId}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={width}
              height={height}
            >
              <g
                fill="none"
                stroke="white"
                strokeWidth="21"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {trace.paths.map((path, index) => (
                  <path
                    key={path}
                    d={path}
                    pathLength="1"
                    style={{
                      animationDelay: `calc(var(--swl-art-delay) + ${index * 0.035}s)`,
                    }}
                  />
                ))}
              </g>
              <rect
                className="swl-mask-finish"
                width={width}
                height={height}
                fill="white"
              />
            </mask>
          </defs>
          <image
            href={source}
            width={width}
            height={height}
            mask={`url(#${maskId})`}
          />
        </svg>
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`swl-doodle ${className ?? ""}`}
      style={{
        backgroundImage: `url(${source})`,
      }}
    />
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
  if ((!photo || failed === photo.src) && !placeholder) return null;
  const showPhoto = photo && failed !== photo.src;
  return (
    <figure className={`swl-photo swl-photo-${slot}`}>
      <Doodle
        name={
          slot === "storyDetail" || slot === "gallerySunset"
            ? "tape-3"
            : slot === "galleryPortrait" || slot === "storyPortrait"
              ? "tape-2"
              : "washi-tape"
        }
        className="swl-tape"
      />
      <div className="swl-photo-crop">
        {showPhoto ? (
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes={
              slot.startsWith("story")
                ? "(max-width: 767px) 47vw, 335px"
                : slot.startsWith("gallery")
                  ? "(max-width: 767px) 64vw, 390px"
                  : "(max-width: 767px) 85vw, 350px"
            }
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
