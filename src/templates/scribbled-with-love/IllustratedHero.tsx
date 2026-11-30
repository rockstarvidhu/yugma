"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { PortraitInkMask } from "./PortraitInkMask";
import { art } from "./art";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export function IllustratedHero({
  photo,
  caption,
}: {
  photo?: CoverPhotoSource;
  caption?: string;
}) {
  const inkMask = useId();
  const [failed, setFailed] = useState<string>();
  if (photo && failed !== photo.src)
    return (
      <figure className="swl-portrait swl-portrait-personal">
        <div className="swl-portrait-crop">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(max-width: 767px) 80vw, 410px"
            unoptimized={
              photo.src.startsWith("blob:") ||
              photo.src.startsWith("/api/") ||
              photo.src.startsWith("/i/")
            }
            loading="eager"
            fetchPriority="high"
            style={{
              objectFit: "cover",
              objectPosition: photo.focalPosition
                ? `${photo.focalPosition.x * 100}% ${photo.focalPosition.y * 100}%`
                : undefined,
            }}
            onError={() => setFailed(photo.src)}
          />
        </div>
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  const sizes = "(max-width: 767px) 84vw, (max-width: 1100px) 43vw, 512px";
  return (
    <figure className="swl-portrait swl-portrait-illustration">
      <span className="swl-portrait-wash" aria-hidden="true" />
      <div className="swl-portrait-layers">
        <PortraitInkMask id={inkMask} />
        <Image
          className="swl-portrait-color"
          src={art + "/v3.1/hero/couple-watercolour.png"}
          alt="Watercolour illustration of a couple looking at one another"
          fill
          sizes={sizes}
          quality={85}
          loading="eager"
          fetchPriority="high"
        />
        <Image
          className="swl-portrait-ink"
          style={{ maskImage: `url(#${inkMask})` }}
          src={art + "/v3.1/hero/couple-ink.png"}
          alt=""
          aria-hidden="true"
          fill
          sizes={sizes}
          loading="eager"
        />
      </div>
    </figure>
  );
}
