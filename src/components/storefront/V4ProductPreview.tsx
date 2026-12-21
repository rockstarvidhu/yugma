"use client";
import { GazetteCover } from "./HeroBanner";

import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { productEnvironment } from "./product-environments";
import { V4Icon } from "./V4Icon";
import { useEffect, useRef, useState } from "react";
import type { StorefrontTemplate } from "@/templates/storefront-listing";

type Scene = { src: string; label: string; video?: string };
const photographs: Record<string, Scene[]> = {
  nayanakavya: [
    {
      src: "/templates/entre-nous/backgrounds/story-bougainvillea.webp",
      label: "Bougainvillea story backdrop",
    },
    {
      src: "/templates/entre-nous/backgrounds/events-shadow.webp",
      label: "Celebrations backdrop",
    },
  ],
  mazha: [
    {
      src: "/invitations/mazha/lake/mehendi.webp",
      label: "Mehendi illustration",
    },
    {
      src: "/invitations/mazha/lake/wedding.webp",
      label: "Wedding ceremony illustration",
    },
    {
      src: "/invitations/mazha/lake/boat.webp",
      label: "Jasmine canoe farewell",
    },
  ],
  "scribbled-with-love": [
    {
      src: "/invitations/scribbled-with-love/v3.1/photos/gallery-01-portrait.webp",
      label: "Fictional portrait from the gallery",
    },
    {
      src: "/invitations/scribbled-with-love/v3.1/photos/gallery-02-travel.webp",
      label: "Fictional travel photograph",
    },
  ],
  noor: [
    {
      src: "/templates/noor/films/hero-mobile.webp",
      label: "Noor opening film",
      video: "/templates/noor/films/hero-mobile.mp4",
    },
    { src: "/templates/noor/hero-compact.webp", label: "Champagne light" },
  ],
  "vow-in-velvet": [
    {
      src: "/templates/vow-in-velvet/photobooth.webp",
      label: "Photobooth scene",
    },
    {
      src: "/templates/vow-in-velvet/photography/foreheads.webp",
      label: "Couple portrait",
    },
  ],
  "the-terrace": [
    {
      src: "/templates/the-terrace/opening-poster.webp",
      label: "Opening film",
      video: "/templates/the-terrace/opening.mp4",
    },
    {
      src: "/templates/the-terrace/kochi-portrait.webp",
      label: "Couple portrait",
    },
  ],
  "temple-vows": [
    {
      src: "/templates/temple-vows/moments-jasmine.webp",
      label: "Jasmine photograph",
    },
    {
      src: "/templates/temple-vows/moments-courtyard.webp",
      label: "Courtyard photograph",
    },
  ],
};

export function V4ProductPreview({
  id,
  preview,
}: {
  id: string;
  preview: StorefrontTemplate["preview"];
}) {
  const scenes = [
    { src: preview.src, label: "Invitation cover" },
    ...(photographs[id] ?? []),
  ];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = scenes[active];
  const environment = productEnvironment(id);
  const mobileSource = environment.mobile
    ? getImageProps({
        src: environment.mobile,
        alt: "",
        fill: true,
        sizes: "100vw",
      }).props.srcSet
    : undefined;

  useEffect(() => {
    const node = stage.current;
    let visible = true;
    const update = () => {
      const running = visible && !document.hidden;
      if (node) node.dataset.running = String(running);
      if (!running) video.current?.pause();
    };
    const observer =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
          })
        : undefined;
    if (node) observer?.observe(node);
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  function step(direction: number) {
    setActive(
      (current) => (current + direction + scenes.length) % scenes.length,
    );
  }

  return (
    <div className="ux-preview-visual">
      <div
        className="ux-preview-stage"
        ref={stage}
        data-atmosphere={environment.kind}
        data-manual-pause={paused || undefined}
        style={
          {
            "--environment-color": environment.color,
            "--environment-focus": environment.focus,
            "--environment-intensity": environment.intensity,
          } as CSSProperties
        }
      >
        {environment.src && (
          <picture className="ux-preview-background">
            {mobileSource && (
              <source
                media="(max-width: 680px)"
                srcSet={mobileSource}
                sizes="100vw"
              />
            )}
            <Image
              src={environment.src}
              alt=""
              fill
              sizes="(max-width: 850px) 100vw, 56vw"
            />
          </picture>
        )}
        <span className="ux-preview-light" aria-hidden="true" />
        <figure
          className="yv4-product-phone ux-preview-phone"
          data-noor-cover={id === "noor" && active === 0 ? "" : undefined}
          style={{ viewTransitionName: "invitation-" + id }}
        >
          {id === "wedding-gazette" && active === 0 ? (
            <GazetteCover sizes="(max-width: 680px) 62vw, 316px" priority />
          ) : scene.video ? (
            <video
              key={scene.label}
              ref={video}
              muted
              playsInline
              controls
              preload="none"
              poster={scene.src}
              src={scene.video}
              aria-label={scene.label}
            />
          ) : (
            <Image
              src={scene.src}
              alt={active === 0 ? preview.alt : scene.label}
              fill
              sizes="(max-width: 680px) 62vw, 316px"
              loading={active === 0 ? "eager" : "lazy"}
              unoptimized={active === 0 && id === "noor"}
            />
          )}
          {(id !== "noor" || active !== 0) && (
            <span className="yv4-preview-mark">YUGMA · DEMO</span>
          )}
        </figure>
        {id === "noor" && active === 0 && (
          <span className="yv4-preview-mark">YUGMA · DEMO</span>
        )}
        {scenes.length > 1 && (
          <div
            className="ux-preview-arrows"
            role="group"
            aria-label="Cycle invitation scenes"
          >
            <button
              type="button"
              aria-label="Previous scene"
              onClick={() => step(-1)}
            >
              <V4Icon name="back" size={18} />
            </button>
            <button
              type="button"
              aria-label="Next scene"
              onClick={() => step(1)}
            >
              <V4Icon name="arrow" size={18} />
            </button>
          </div>
        )}
        <button
          type="button"
          className="ux-pause-atmosphere"
          aria-label={
            paused ? "Resume preview atmosphere" : "Pause preview atmosphere"
          }
          onClick={() => setPaused((value) => !value)}
        >
          <V4Icon name={paused ? "play" : "pause"} size={15} />
        </button>
        <span className="sr-only" role="status">
          {scene.label}, {active + 1} of {scenes.length}
        </span>
      </div>
      {scenes.length > 1 && (
        <div
          className="yv4-product-thumbs ux-preview-thumbs"
          aria-label="Invitation scenes"
          role="group"
        >
          {scenes.map(({ src, label }, index) => (
            <button
              type="button"
              key={label}
              aria-label={label}
              aria-pressed={active === index}
              data-noor-cover={id === "noor" && index === 0 ? "" : undefined}
              onClick={() => setActive(index)}
            >
              <Image src={src} alt="" fill sizes="64px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
