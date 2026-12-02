"use client";

import { useEffect, useRef, useState } from "react";
import "./background-music.css";

const volume = 0.32;
const startingVolume = 0.015;
const fadeMs = 1500;

export function BackgroundMusic({ src }: { src: string }) {
  const media = useRef<HTMLAudioElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const manualToggle = useRef<() => void>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = media.current;
    if (!element) return;
    const audio: HTMLAudioElement = element;

    let intentionalPause = false;
    let triedGesture = false;
    let failed = false;
    let active = true;
    let fadeFrame = 0;

    function stopFade() {
      cancelAnimationFrame(fadeFrame);
    }

    function fadeIn() {
      stopFade();
      // Some mobile browsers reserve volume control for the device.
      if (audio.volume !== startingVolume) return;
      const start = performance.now();
      function frame(now: number) {
        const progress = Math.min((now - start) / fadeMs, 1);
        audio.volume = startingVolume + (volume - startingVolume) * progress;
        if (progress < 1) fadeFrame = requestAnimationFrame(frame);
      }
      fadeFrame = requestAnimationFrame(frame);
    }

    function started() {
      triedGesture = true;
      setPlaying(true);
      fadeIn();
    }

    function stopped() {
      stopFade();
      setPlaying(false);
    }

    function unavailable() {
      failed = true;
      stopped();
    }

    function play() {
      if (!audio.paused || intentionalPause) return;
      audio.volume = startingVolume;
      void audio.play().catch(() => {
        if (active && audio.paused) stopped();
      });
    }

    function onGesture(event: Event) {
      if (
        !event.isTrusted ||
        triedGesture ||
        failed ||
        intentionalPause ||
        !audio.paused ||
        (event.target instanceof Node && toggle.current?.contains(event.target))
      )
        return;
      triedGesture = true;
      play();
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " ") onGesture(event);
    }

    manualToggle.current = () => {
      if (!audio.paused) {
        intentionalPause = true;
        audio.pause();
        return;
      }
      triedGesture = true;
      intentionalPause = false;
      if (failed) {
        failed = false;
        audio.load();
      }
      play();
    };

    audio.addEventListener("playing", started);
    audio.addEventListener("pause", stopped);
    audio.addEventListener("ended", stopped);
    audio.addEventListener("error", unavailable);
    document.addEventListener("click", onGesture, true);
    document.addEventListener("keydown", onKey, true);
    play();

    return () => {
      active = false;
      manualToggle.current = null;
      stopFade();
      audio.removeEventListener("playing", started);
      audio.removeEventListener("pause", stopped);
      audio.removeEventListener("ended", stopped);
      audio.removeEventListener("error", unavailable);
      document.removeEventListener("click", onGesture, true);
      document.removeEventListener("keydown", onKey, true);
      audio.pause();
    };
  }, [src]);

  return (
    <div className="yugma-background-music">
      <audio ref={media} src={src} preload="none" loop />
      <button
        ref={toggle}
        type="button"
        className="yugma-background-music__toggle"
        aria-label={
          playing ? "Pause background music" : "Play background music"
        }
        onClick={() => manualToggle.current?.()}
      >
        <span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            {playing ? (
              <path d="M4 3h2.5v10H4zm5.5 0H12v10H9.5z" />
            ) : (
              <path d="M5 3v10l8-5z" />
            )}
          </svg>
        </span>
      </button>
    </div>
  );
}
