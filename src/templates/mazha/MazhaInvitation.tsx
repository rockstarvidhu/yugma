"use client";

import { GuestLinks } from "../GuestDetails";
import { heroDetails } from "../ceremony";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import type { InvitationTemplateProps } from "@/templates/types";
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import { guestTracks } from "../guest-tracks";
import { MazhaSections } from "./MazhaSections";
import { mazhaAssets } from "./assets";
import {
  openingDuration,
  openingFrame,
  revealedFrame,
  sealedFrame,
} from "./choreography";
import { fabricPattern, loadRig, paintRain, paintUmbrella } from "./stage";
import { Backwaters } from "./Backwaters";
import "./mazha.css";

type Stage = "sealed" | "opening" | "open";

export type MazhaProps = InvitationTemplateProps &
  Pick<React.ComponentProps<typeof MazhaSections>, "demoPhotos">;
export function MazhaInvitation(props: MazhaProps) {
  const {
    invitation,
    embedded: isEmbedded,
    privateDraftId,
    publishedCover,
    publishedGallery,
    liveRsvpSlug,
    gestureSoundtrack = guestTracks.mazha,
    musicPosition,
    demoPhotos,
  } = props;
  const embedded = usePhoneSection() !== null || isEmbedded;
  const lake = invitation.mazha?.edition === "backwaters";
  const hero = heroDetails("mazha", invitation);
  const { couple } = invitation;
  const scene = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = useRef<Stage>(embedded ? "open" : "sealed");
  const started = useRef(0);
  const redraw = useRef<(() => void) | null>(null);
  const musicActivation = useRef<(() => void) | null>(null);
  const root = useRef<HTMLElement>(null);
  const [view, setView] = useState<Stage>(embedded ? "open" : "sealed");

  if (!embedded && !lake) {
    preload(mazhaAssets.opening, { as: "image", fetchPriority: "high" });
    preload(mazhaAssets.folded, { as: "image", fetchPriority: "high" });
  }
  if (!lake) {
    preload(mazhaAssets.landscape, { as: "image", fetchPriority: "high" });
    preload(mazhaAssets.couple, { as: "image" });
    preload("/invitations/mazha/chilanka-malayalam.woff2", {
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous",
    });
  }
  function reveal(skip = false) {
    if (stage.current === "open" || (!skip && stage.current === "opening"))
      return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    stage.current = skip || reduce ? "open" : "opening";
    started.current = performance.now();
    setView(stage.current);
    redraw.current?.();
  }

  useEffect(() => {
    if (view === "open" && !embedded)
      heading.current?.focus({ preventScroll: true });
  }, [view, embedded]);

  const finished = lake && view === "open";
  useEffect(() => {
    if (lake) return;
    const section = scene.current;
    const surface = canvas.current;
    if (!section || !surface) return;

    const ctx = surface.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const origin = performance.now();
    let rig: Awaited<ReturnType<typeof loadRig>> | undefined;
    let pattern: CanvasPattern | null = null;
    let disposed = false;
    let onscreen = true;
    let animation = 0;
    let width = 0;
    let height = 0;
    let resolution = 1;
    let sizeDirty = true;
    let scroll = 0;
    let lastParallax = -1;
    let lastFrame: ReturnType<typeof openingFrame> | undefined;

    function queue() {
      if (!animation && !disposed) animation = requestAnimationFrame(draw);
    }

    function draw(now: number) {
      animation = 0;
      if (!section || !surface) return;
      if (sizeDirty) {
        sizeDirty = false;
        width = section.clientWidth;
        height = section.clientHeight;
        resolution = Math.min(window.devicePixelRatio || 1, 1.75);
        const pixelWidth = Math.round(width * resolution);
        const pixelHeight = Math.round(height * resolution);
        if (surface.width !== pixelWidth) surface.width = pixelWidth;
        if (surface.height !== pixelHeight) surface.height = pixelHeight;
      }
      const opening = stage.current === "opening";
      const elapsed = opening ? now - started.current : 0;
      if (opening && (elapsed >= openingDuration || reduced.matches)) {
        stage.current = "open";
        setView("open");
      }
      const frame =
        stage.current === "open"
          ? revealedFrame
          : opening
            ? openingFrame(elapsed)
            : sealedFrame;
      if (frame !== lastFrame) {
        lastFrame = frame;
        section.style.setProperty("--mazha-cue", String(frame.cue));
        section.style.setProperty(
          "--mazha-landscape",
          `${frame.landscape * 111 - 11}%`,
        );

        section.style.setProperty("--mazha-title", String(frame.title));
        section.style.setProperty("--mazha-names", String(frame.names));
      }
      const parallax = reduced.matches ? 0 : scroll;
      if (parallax !== lastParallax) {
        lastParallax = parallax;
        section.style.setProperty("--mazha-scroll", `${parallax}px`);
        const seam = Math.min(27, parallax * 0.064);
        root.current?.style.setProperty("--mazha-seam-lift", `${seam}px`);
      }

      if (ctx && width && height) {
        ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const dimensions = { width, height };
        const clock = reduced.matches ? 0 : (now - origin) / 1000;
        if (rig) {
          paintUmbrella(
            ctx,
            dimensions,
            frame,
            rig,
            pattern,
            reduced.matches ? 0 : now,
            reduced.matches ? 0 : scroll,
          );
          if (section.dataset.rig !== "ready") section.dataset.rig = "ready";
        }
        if (!reduced.matches)
          paintRain(ctx, dimensions, clock, elapsed / 1000, frame);
      }

      if (
        !document.hidden &&
        (stage.current === "opening" || (!reduced.matches && onscreen))
      )
        queue();
    }

    function resize() {
      sizeDirty = true;
      queue();
    }

    function onScroll() {
      if (!section) return;
      scroll = Math.min(
        height,
        Math.max(0, -section.getBoundingClientRect().top),
      );
      queue();
    }

    const sizeObserver = new ResizeObserver(resize);
    const viewObserver = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      section.toggleAttribute("data-visible", onscreen);
      if (onscreen) queue();
    });

    // Let the local poster remain in place if Canvas or image decoding is unavailable.
    if (ctx) {
      void loadRig()
        .then((images) => {
          if (disposed) return;
          rig = images;
          pattern = fabricPattern(ctx, images.fabric);
          queue();
        })
        .catch(() => {});
    }

    redraw.current = queue;
    sizeObserver.observe(section);
    viewObserver.observe(section);
    reduced.addEventListener("change", queue);
    function onVisibility() {
      section?.toggleAttribute("data-paused", document.hidden);
      queue();
    }
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();
    window.addEventListener("scroll", onScroll, { passive: true });
    resize();
    onScroll();

    return () => {
      disposed = true;
      redraw.current = null;
      cancelAnimationFrame(animation);
      sizeObserver.disconnect();
      viewObserver.disconnect();
      reduced.removeEventListener("change", queue);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
    };
  }, [lake]);

  const names = `${couple.partnerOne} & ${couple.partnerTwo}`;

  return (
    <main
      ref={root}
      className="mazha-invitation"
      data-lake={lake || undefined}
      data-mazha-stage={view}
    >
      {!embedded && invitation.music?.enabled !== false && (
        <BackgroundMusic
          src={gestureSoundtrack}
          activationRef={musicActivation}
          showControls={view === "open"}
          positionRef={musicPosition}
          preferenceKey={embedded || privateDraftId ? undefined : "mazha"}
        />
      )}
      {view !== "open" && (
        <noscript>
          <style>{`
        .mazha-invitation[data-lake] .mazha-stage { display:none }
        .mazha-invitation[data-lake][data-mazha-stage="sealed"] > .lake { visibility:visible;height:auto }
        .mazha-invitation .mazha-landscape { mask-image: none }
        .mazha-invitation[data-mazha-stage="sealed"] .mazha-hero-text { visibility: visible }
        .mazha-invitation .mazha-rsvp, .mazha-invitation .mazha-calendar { display: none }
        .mazha-invitation .mazha-fallback-canopy { visibility: visible }
        .mazha-invitation .mazha-folded, .mazha-invitation .mazha-open,
        .mazha-invitation .mazha-skip { display: none }
        .mazha-invitation .mazha-title, .mazha-invitation .mazha-names { opacity: 1 }
        .mazha-invitation .mazha-chapters:not([data-open]) { display: block }
      `}</style>
        </noscript>
      )}
      {lake && !finished && (
        <button
          className="mazha-open lake-open"
          type="button"
          onClick={(event) => {
            if (event.nativeEvent.isTrusted) musicActivation.current?.();
            reveal(true);
          }}
        >
          <span>Tap to open</span>
        </button>
      )}
      {!lake && (
        <section
          className="mazha-stage"
          ref={scene}
          aria-label="Mazha invitation opening"
        >
          <div className="mazha-night" aria-hidden="true" />

          <div className="mazha-landscape" aria-hidden="true">
            <div className="mazha-scenery" />
            <div className="mazha-hills" />
            {/* These cutouts retain the approved image registration and native aspect ratio. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="mazha-couple"
              src={mazhaAssets.couple}
              width={270}
              height={189}
              alt=""
            />
            <div className="mazha-leaf-left" />
            <div className="mazha-leaf-right" />
          </div>
          <div className="mazha-fallback-canopy" aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="mazha-folded"
            src={mazhaAssets.folded}
            width={167}
            height={824}
            alt=""
          />
          <canvas ref={canvas} className="mazha-rain" aria-hidden="true" />

          <div className="mazha-hero-text">
            <h1 ref={heading} tabIndex={-1} className="mazha-title" lang="ml">
              മഴ
            </h1>
            <p className="mazha-names">{names}</p>
            {hero && (
              <div className="rain-facts">
                <time dateTime={hero.event.startsAt}>{hero.when}</time>
                <div>{hero.place}</div>
                <GuestLinks
                  venue={hero.event.venue}
                  target="mazha-festivities"
                />
              </div>
            )}
          </div>
          {view !== "open" && (
            <button
              className="mazha-open"
              type="button"
              disabled={view !== "sealed"}
              onClick={(event) => {
                if (event.nativeEvent.isTrusted && stage.current === "sealed")
                  musicActivation.current?.();
                reveal();
              }}
            >
              <span className="mazha-cue">Tap to open</span>
            </button>
          )}
          {view !== "open" && (
            <button
              className="mazha-skip"
              type="button"
              onClick={() => reveal(true)}
            >
              Skip opening
            </button>
          )}
        </section>
      )}
      {lake ? (
        <Backwaters {...props} heading={heading} open={finished} />
      ) : (
        <MazhaSections
          invitation={invitation}
          open={view === "open"}
          privateDraftId={privateDraftId}
          publishedCover={publishedCover}
          publishedGallery={publishedGallery}
          liveRsvpSlug={liveRsvpSlug}
          demoPhotos={demoPhotos}
          rehearsal={Boolean(privateDraftId || demoPhotos)}
        />
      )}
    </main>
  );
}
