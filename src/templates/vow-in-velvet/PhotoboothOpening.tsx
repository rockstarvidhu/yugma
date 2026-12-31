"use client";

import { guestTracks } from "../guest-tracks";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { PhotoboothPhoto, type StripPhoto } from "./PhotoboothPhoto";
import { PHOTOBOOTH_ART } from "./content";
import { WeddingCountdown } from "./WeddingCountdown";

function PhotoStrip({
  photos,
  date,
  eager = false,
}: {
  photos: StripPhoto[];
  date: string;
  eager?: boolean;
}) {
  return (
    <div className="bp-strip" aria-hidden="true">
      {photos.map((item) => (
        <div className="bp-strip-frame" key={item.slot}>
          <PhotoboothPhoto {...item} eager={eager} />
        </div>
      ))}
      <span>{date}</span>
    </div>
  );
}

export function PhotoboothOpening({
  className,
  names,
  connector,
  announcement,
  date,
  time,
  place,
  shortcuts,
  stripDate,
  dateTime,
  photos,
  embedded,
  music,
  soundtrackSrc,
  children,
}: {
  className: string;
  names: readonly [string, string];
  connector: string;
  announcement: string;
  date: string;
  time: string;
  place: string;
  shortcuts: ReactNode;
  stripDate: string;
  dateTime: string;
  photos: StripPhoto[];
  embedded?: boolean;
  music: boolean;
  soundtrackSrc?: string;
  children: ReactNode;
}) {
  const inPhone = usePhoneSection() !== null;
  const [stage, setStage] = useState<"closed" | "printed" | "open">(
    inPhone ? "open" : "closed",
  );
  const [muted, setMuted] = useState(false);
  const soundtrack = useRef<HTMLAudioElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (inPhone || stage === "closed") return;
    scroll.current?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [stage, inPhone]);

  useEffect(() => {
    const track = soundtrack.current;
    return () => track?.pause();
  }, []);

  useEffect(() => {
    const root = scroll.current;
    if (
      stage !== "open" ||
      !root ||
      typeof IntersectionObserver === "undefined"
    )
      return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.setAttribute("data-bp-revealed", "");
          observer.unobserve(target);
        }
      },
      { root, threshold: 0.12 },
    );

    root
      .querySelectorAll("[data-bp-reveal]")
      .forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [stage]);

  function unmuteMusic() {
    const track = soundtrack.current;
    if (!track) return;

    track.muted = false;
    setMuted(false);
    if (track.error) track.load();
    // Start playback in the shutter's click handler, while the gesture is active.
    void track.play().catch(() => setMuted(true));
  }

  function pressShutter() {
    unmuteMusic();
    setStage("printed");
  }

  function toggleMute() {
    if (muted) {
      unmuteMusic();
    } else if (soundtrack.current) {
      soundtrack.current.muted = true;
      setMuted(true);
    }
  }

  const title = (
    <>
      <bdi>{names[0]}</bdi>
      <span>{connector}</span>
      <bdi>{names[1]}</bdi>
    </>
  );

  return (
    <div
      className={`bp-invite ${className}`}
      data-embedded={embedded || undefined}
    >
      {music && !embedded && (
        <audio
          ref={soundtrack}
          src={soundtrackSrc ?? guestTracks["vow-in-velvet"]}
          preload="auto"
          muted={muted}
          loop
        />
      )}
      <div
        className="bp-scroll"
        ref={scroll}
        role="region"
        aria-label="Wedding invitation"
      >
        {stage !== "open" ? (
          <section className="bp-cover" data-stage={stage}>
            {stage === "printed" && (
              <header>
                <p className="bp-kicker" dir="auto">
                  {announcement}
                </p>
                <h1 className="bp-names" tabIndex={-1} ref={heading}>
                  {title}
                </h1>
              </header>
            )}
            <div className="bp-machine">
              <Image
                src={PHOTOBOOTH_ART}
                alt=""
                fill
                sizes="(max-width: 540px) 74vw, 360px"
                loading="eager"
              />
              <div className="bp-output">
                <PhotoStrip photos={photos} date={stripDate} eager />
              </div>
              {stage === "closed" && (
                <>
                  <span className="bp-shutter-note" aria-hidden="true">
                    Press the button
                  </span>
                  <button
                    type="button"
                    className="bp-shutter"
                    aria-label="Press the button"
                    onClick={pressShutter}
                  />
                </>
              )}
            </div>
            {stage === "printed" && (
              <button
                type="button"
                className="bp-action bp-open"
                onClick={() => setStage("open")}
              >
                Open invitation
              </button>
            )}
          </section>
        ) : (
          <>
            <section className="bp-announcement">
              <p className="bp-kicker" dir="auto">
                {announcement}
              </p>
              <h1 className="bp-names" tabIndex={-1} ref={heading}>
                {title}
              </h1>
              <div className="bp-collage">
                <div className="bp-collage-booth">
                  <Image
                    src={PHOTOBOOTH_ART}
                    alt=""
                    fill
                    sizes="(max-width: 540px) 48vw, 260px"
                  />
                </div>
                <div className="bp-date-card">
                  <span>Save our date</span>
                  <time dateTime={dateTime}>{date}</time>
                </div>
                <PhotoStrip photos={photos} date={stripDate} />
              </div>
              <div className="bp-place">
                <strong>{time}</strong>
                <div>{place}</div>
                {shortcuts}
              </div>
              <WeddingCountdown key={dateTime} startsAt={dateTime} />
            </section>
            {children}
          </>
        )}
      </div>
      {stage !== "closed" && music && !embedded && (
        <button className="bp-mute" type="button" onClick={toggleMute}>
          {muted ? "Unmute music" : "Mute music"}
        </button>
      )}
    </div>
  );
}
