"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import "./background-music.css";

const volume = 0.32;
const startingVolume = 0.015;
const fadeMs = 1500;

export function BackgroundMusic({
  src,
  activationRef,
  showControls = true,
  positionRef,
  preferenceKey,
  preload = "none",
  manual = false,
  loop = true,
}: {
  src: string;
  activationRef?: RefObject<(() => void) | null>;
  showControls?: boolean;
  positionRef?: RefObject<number>;
  preferenceKey?: string;
  preload?: "none" | "auto";
  manual?: boolean;
  loop?: boolean;
}) {
  const media = useRef<HTMLAudioElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const manualToggle = useRef<() => void>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = media.current;
    if (!element) return;
    const audio: HTMLAudioElement = element;

    const storageKey =
      preferenceKey && `yugma:invitation-music:${preferenceKey}`;
    let intentionalPause = false;
    let muted = audio.muted;
    if (storageKey) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
        intentionalPause = saved?.paused === true;
        if (typeof saved?.muted === "boolean") muted = saved.muted;
      } catch {
        // Playback is still available if this browser blocks local storage.
      }
    }
    if (audio.muted !== muted) audio.muted = muted;
    let listeningForActivation = false;
    let attempt = 0;
    let failed = false;
    let active = true;
    let fadeFrame = 0;

    function savePreference() {
      if (!storageKey) return;
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ paused: intentionalPause, muted }),
        );
      } catch {
        // Keep the preference for the current invitation when storage is unavailable.
      }
    }

    function stopFade() {
      cancelAnimationFrame(fadeFrame);
    }

    function fade(
      from: number,
      to: number,
      duration: number,
      done?: () => void,
    ) {
      stopFade();
      const start = performance.now();
      function frame(now: number) {
        const progress = Math.min(Math.max(0, now - start) / duration, 1);
        const next = from + (to - from) * progress;
        audio.volume = next;
        // Some mobile browsers reserve output volume for the device.
        if (Math.abs(audio.volume - next) > 0.001) done?.();
        else if (progress < 1) fadeFrame = requestAnimationFrame(frame);
        else done?.();
      }
      fadeFrame = requestAnimationFrame(frame);
    }

    function fadeIn() {
      if (audio.volume === startingVolume) fade(startingVolume, volume, fadeMs);
    }

    function started() {
      if (audio.paused || intentionalPause) return;
      stopListeningForActivation();
      setPlaying(!audio.muted);
      fadeIn();
    }

    function stopped() {
      stopFade();
      setPlaying(false);
    }

    function unavailable() {
      failed = true;
      stopListeningForActivation();
      stopped();
    }

    function play() {
      if (!audio.paused || audio.muted || intentionalPause) return;
      const currentAttempt = ++attempt;
      audio.volume = startingVolume;
      void audio.play().then(
        () => {
          if (!active || currentAttempt !== attempt) return;
          stopListeningForActivation();
          if (!audio.paused && !audio.ended) setPlaying(!audio.muted);
        },
        (error: unknown) => {
          if (!active || currentAttempt !== attempt) return;
          if (audio.paused) stopped();
          if (
            error instanceof DOMException &&
            error.name === "NotAllowedError" &&
            !activationRef &&
            !manual &&
            !intentionalPause &&
            !failed
          ) {
            listenForActivation();
          } else {
            stopListeningForActivation();
          }
        },
      );
    }

    function onGesture(event: Event) {
      const button = toggle.current;
      if (
        !event.isTrusted ||
        failed ||
        intentionalPause ||
        (button && event.composedPath().includes(button))
      )
        return;
      // Invoke play in the native event so Safari still sees the activation.
      play();
    }

    function onPointerUp(event: PointerEvent) {
      if (event.isPrimary && event.pointerType !== "mouse") onGesture(event);
    }

    function onKey(event: KeyboardEvent) {
      if (
        !event.repeat &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.key === "Enter" || event.key === " ")
      )
        onGesture(event);
    }

    function listenForActivation() {
      if (listeningForActivation) return;
      listeningForActivation = true;
      document.addEventListener("pointerup", onPointerUp, true);
      document.addEventListener("touchend", onGesture, {
        capture: true,
        passive: true,
      });
      document.addEventListener("click", onGesture, true);
      document.addEventListener("keydown", onKey, true);
    }

    function stopListeningForActivation() {
      if (!listeningForActivation) return;
      listeningForActivation = false;
      document.removeEventListener("pointerup", onPointerUp, true);
      document.removeEventListener("touchend", onGesture, true);
      document.removeEventListener("click", onGesture, true);
      document.removeEventListener("keydown", onKey, true);
    }

    function onVolumeChange() {
      if (muted === audio.muted) return;
      muted = audio.muted;
      savePreference();
      setPlaying(!audio.paused && !audio.ended && !muted);
    }

    manualToggle.current = () => {
      if (manual && !audio.getAttribute("src")) audio.src = src;
      if (!audio.paused && !audio.muted && !intentionalPause) {
        intentionalPause = true;
        savePreference();
        ++attempt;
        stopListeningForActivation();
        if (manual) fade(audio.volume, 0, 320, () => audio.pause());
        else audio.pause();
        return;
      }
      intentionalPause = false;
      muted = false;
      audio.muted = false;
      savePreference();
      if (!audio.paused) {
        if (manual) fade(audio.volume, volume, fadeMs);
        setPlaying(true);
        return;
      }
      if (failed) {
        failed = false;
        audio.load();
      }
      play();
    };

    function restorePosition() {
      if (positionRef?.current && positionRef.current < audio.duration)
        audio.currentTime = positionRef.current;
    }

    audio.addEventListener("loadedmetadata", restorePosition);
    audio.addEventListener("playing", started);
    audio.addEventListener("volumechange", onVolumeChange);
    audio.addEventListener("pause", stopped);
    audio.addEventListener("ended", stopped);
    audio.addEventListener("error", unavailable);
    // play() starts loading when needed, even with preload="none".
    if (activationRef) activationRef.current = play;
    else if (!manual) play();

    return () => {
      if (activationRef) activationRef.current = null;
      if (positionRef && audio.readyState > 0)
        positionRef.current = audio.currentTime;
      active = false;
      manualToggle.current = null;
      stopFade();
      audio.removeEventListener("loadedmetadata", restorePosition);
      audio.removeEventListener("playing", started);
      audio.removeEventListener("volumechange", onVolumeChange);
      audio.removeEventListener("pause", stopped);
      audio.removeEventListener("ended", stopped);
      audio.removeEventListener("error", unavailable);
      stopListeningForActivation();
      if (!audio.paused) audio.pause();
      if (manual && audio.hasAttribute("src")) {
        audio.removeAttribute("src");
        audio.load();
      }
    };
  }, [src, activationRef, positionRef, preferenceKey, manual]);

  return (
    <div className="yugma-background-music">
      <audio
        key={src}
        ref={media}
        src={manual ? undefined : src}
        preload={preload}
        loop={loop}
      />
      {showControls && (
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
      )}
    </div>
  );
}
