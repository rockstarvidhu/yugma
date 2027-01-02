"use client";

import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { terraceEnvelope, terraceSoundtrack } from "./content";

type OpeningStage = "sealed" | "opening" | "revealing" | "open";

export function TerraceOpening({
  children,
  embedded,
  music,
  soundtrackSrc,
}: {
  children: ReactNode;
  embedded?: boolean;
  music: boolean;
  soundtrackSrc?: string;
}) {
  const inPhone = usePhoneSection() !== null;
  const [stage, setStage] = useState<OpeningStage>(
    embedded || inPhone ? "open" : "sealed",
  );
  const [paper, setPaper] = useState(false);
  const [filmStarted, setFilmStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const openedByGuest = useRef(false);

  useEffect(() => {
    if (stage !== "sealed") return;
    // The preview reuses its iframe when switching between Phone and Laptop.
    // Re-select the video source while the envelope is still closed.
    const media = window.matchMedia?.(terraceEnvelope.laptopMedia);
    const reload = () => video.current?.load();
    media?.addEventListener("change", reload);
    return () => media?.removeEventListener("change", reload);
  }, [stage]);

  useEffect(() => {
    const track = audio.current;
    return () => {
      if (track && !track.paused) track.pause();
    };
  }, [music]);

  useEffect(() => {
    if (stage !== "opening" && stage !== "revealing") return;
    const finish = window.setTimeout(
      () => {
        if (stage === "opening") finishClip();
        else setStage("open");
      },
      stage === "opening" ? 4500 : 650,
    );
    return () => window.clearTimeout(finish);
  }, [stage]);

  useEffect(() => {
    if (stage !== "open" || !content.current) return;
    if (openedByGuest.current) {
      content.current.querySelector<HTMLElement>("#terrace-title")?.focus({
        preventScroll: true,
      });
    }
    if (
      inPhone ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    )
      return;

    const root = embedded ? content.current.closest(".terrace-letter") : null;
    const bottom = root?.getBoundingClientRect().bottom ?? window.innerHeight;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.removeAttribute("data-terrace-pending");
          observer.unobserve(entry.target);
        }
      },
      { root, threshold: 0.08 },
    );

    const elements = [
      ...content.current.querySelectorAll("[data-terrace-reveal]"),
    ];
    for (const element of elements) {
      if (element.getBoundingClientRect().top >= bottom) {
        element.setAttribute("data-terrace-pending", "");
        observer.observe(element);
      }
    }

    return () => {
      observer.disconnect();
      for (const element of elements)
        element.removeAttribute("data-terrace-pending");
    };
  }, [stage, embedded, inPhone]);

  function playMusic() {
    void audio.current?.play()?.catch(() => setPlaying(false));
  }

  function finishClip() {
    setStage((current) => (current === "opening" ? "revealing" : current));
  }

  function openInvitation() {
    if (stage !== "sealed") return;
    openedByGuest.current = true;
    playMusic();
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;
    if (reduced || !video.current || video.current.error) {
      setStage("open");
      return;
    }
    setStage("opening");
    void video.current.play()?.catch(finishClip);
  }

  return (
    <div className="terrace-opening" data-stage={stage}>
      {music && (
        <audio
          ref={audio}
          src={soundtrackSrc ?? terraceSoundtrack.src}
          preload="none"
          loop
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setAudioFailed(true)}
        />
      )}
      {stage !== "open" && (
        <section
          className="terrace-envelope"
          aria-label="Sealed wedding invitation"
          data-paper={paper || undefined}
          onAnimationEnd={(event) => {
            if (stage === "revealing" && event.target === event.currentTarget)
              setStage("open");
          }}
        >
          <video
            ref={video}
            className="terrace-envelope-film"
            data-started={filmStarted || undefined}
            preload="auto"
            muted
            playsInline
            aria-hidden="true"
            onPlaying={() => setFilmStarted(true)}
            onTimeUpdate={({ currentTarget }) => {
              if (currentTarget.currentTime >= currentTarget.duration - 0.26)
                setPaper(true);
            }}
            onEnded={finishClip}
            onError={finishClip}
          >
            <source
              src={terraceEnvelope.laptopSrc}
              type="video/mp4"
              media={terraceEnvelope.laptopMedia}
            />
            <source src={terraceEnvelope.src} type="video/mp4" />
          </video>
          <button
            id="terrace-open-invitation"
            className="terrace-unseal"
            type="button"
            aria-disabled={stage !== "sealed" || undefined}
            onClick={openInvitation}
          >
            <span className="terrace-unseal-label">Open Invitation</span>
          </button>
        </section>
      )}
      <div
        ref={content}
        className="terrace-opening-content"
        aria-hidden={stage !== "open" || undefined}
        inert={stage !== "open"}
      >
        {children}
      </div>
      {music && stage === "open" && !audioFailed && (
        <button
          className="terrace-music"
          type="button"
          onClick={() => {
            if (audio.current?.paused) playMusic();
            else audio.current?.pause();
          }}
        >
          {playing ? "Pause music" : "Play music"}
        </button>
      )}
    </div>
  );
}
