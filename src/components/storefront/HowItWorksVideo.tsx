"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { V4Icon } from "./V4Icon";

const languages = [
  { code: "ml", label: "മലയാളം" },
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "ta", label: "தமிழ்" },
] as const;

type Language = (typeof languages)[number];

const mediaPath = "/videos/how-it-works";

export function HowItWorksVideo() {
  const titleId = useId();
  const languageId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [language, setLanguage] = useState<Language | null>(null);
  const [failed, setFailed] = useState(false);

  function chooseLanguage(choice: Language) {
    flushSync(() => {
      setLanguage(choice);
      setFailed(false);
    });
    // Start the selected version during the click, including on mobile.
    void video.current?.play().catch(() => {
      // Native controls are available when the browser blocks playback.
    });
  }

  return (
    <>
      <button
        type="button"
        className="yv4-button yv4-button--outline yv4-video-trigger"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <V4Icon name="play" size={16} /> Watch the video
      </button>
      <dialog
        ref={dialog}
        className="yv4-video-dialog"
        aria-labelledby={titleId}
        onClose={() => {
          video.current?.pause();
          setLanguage(null);
          setFailed(false);
        }}
      >
        <div className="yv4-video-header">
          <h2 id={titleId}>How it works</h2>
          <button
            type="button"
            className="yv4-video-close"
            aria-label="Close video"
            onClick={() => dialog.current?.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div
          className="yv4-video-languages"
          role="group"
          aria-labelledby={languageId}
        >
          <p id={languageId}>Choose a language</p>
          <div className="yv4-video-options">
            {languages.map((choice) => (
              <button
                key={choice.code}
                type="button"
                lang={choice.code}
                aria-pressed={language?.code === choice.code}
                onClick={() => chooseLanguage(choice)}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
        <div className="yv4-video-screen">
          {language && !failed && (
            <video
              key={language.code}
              ref={video}
              controls
              playsInline
              lang={language.code}
              aria-label={`YUGMA explainer · ${language.label}`}
              src={`${mediaPath}/${language.code}.mp4`}
              poster={`${mediaPath}/poster.webp`}
              onError={() => setFailed(true)}
            >
              <track
                kind="captions"
                srcLang={language.code}
                label={language.label}
                src={`${mediaPath}/${language.code}.vtt`}
                default
              />
            </video>
          )}
        </div>
        {failed && (
          <p role="alert" className="yv4-video-error">
            The video couldn’t load. Select a language to try again.
          </p>
        )}
        <Link className="yv4-video-explore" href="/templates">
          Explore Templates <V4Icon name="arrow" size={16} />
        </Link>
      </dialog>
    </>
  );
}
