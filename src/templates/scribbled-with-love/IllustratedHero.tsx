"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { art } from "./art";
import type { CoverPhotoSource } from "@/lib/cover-photo";

export function IllustratedHero({
  photo,
  caption,
}: {
  photo?: CoverPhotoSource;
  caption?: string;
}) {
  const mask = useId();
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
  return (
    <figure className="swl-portrait">
      <svg
        role="img"
        aria-label="Watercolour illustration of a couple looking at one another"
        viewBox="0 0 298 281"
      >
        <defs>
          <mask
            id={mask}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="298"
            height="281"
          >
            <g
              fill="none"
              stroke="white"
              strokeWidth="44"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                pathLength="1"
                d="M64 119 Q82 71 91 51 Q117 12 149 31 Q183 35 161 57 L129 80 Q141 111 117 120 Q92 117 88 91"
              />
              <path
                pathLength="1"
                d="M141 103 Q174 55 200 77 Q244 90 238 146 L219 174 Q213 122 186 112 Q182 151 150 148"
              />
              <path
                pathLength="1"
                d="M83 104 Q53 131 30 199 L18 245 Q53 171 86 153 L67 245 Q106 185 119 132 M125 251 Q142 181 178 160 L156 246 Q192 184 222 162 Q254 184 264 252"
              />
            </g>
          </mask>
        </defs>
        <image
          className="swl-portrait-ink"
          href={art + "/v3/couple-ink.png"}
          width="298"
          height="281"
          mask={`url(#${mask})`}
        />
        <image
          className="swl-portrait-color"
          href={art + "/v3/couple-color.png"}
          width="298"
          height="281"
        />
      </svg>
    </figure>
  );
}
