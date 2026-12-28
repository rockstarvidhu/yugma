"use client";

import { useEffect, useRef, useState } from "react";
import { usePhoneSection } from "@/components/studio/phoneNavigation";
import type { Invitation } from "@/lib/invitation-schema";
import { initial } from "@/templates/after-hours/content";
import { BackgroundMusic } from "./BackgroundMusic";
import "./invitation-opening.css";

type Props = {
  embedded?: boolean;
  soundtrack?: string;
  onBegin?: () => void;
} & (
  | {
      design:
        | "noor"
        | "all-of-us"
        | "after-hours"
        | "under-the-same-sky"
        | "scribbled-with-love"
        | "wedding-gazette";
      couple: Invitation["couple"];
    }
  | { design: "the-long-way" | "wedding-issue" | "contact-sheet" }
);

export function InvitationOpening(props: Props) {
  const editing = usePhoneSection() !== null;
  if (editing || props.embedded) return null;
  return <GuestOpening {...props} />;
}

function Moon() {
  return (
    <svg
      className="opening-orbit"
      viewBox="0 0 240 124"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth=".7">
        <ellipse
          cx="120"
          cy="62"
          rx="98"
          ry="34"
          transform="rotate(-16 120 62)"
        />
        <circle cx="120" cy="62" r="55" strokeDasharray="1 4" />
        <circle cx="120" cy="62" r="47" />
        <path d="M25 62h25m140 0h25M120 6v16m0 80v16" />
      </g>
      <g fill="currentColor">
        <path d="M123 35a27 27 0 1 0 24 38 24 24 0 0 1-24-38" />
        <path d="m136 36 2 11 8 3-8 2-2 12-2-12-8-2 8-3zM55 54l2 6 6 2-6 2-2 6-2-6-6-2 6-2zm130 0 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <circle cx="39" cy="95" r="2.4" />
        <circle cx="201" cy="29" r="2.4" />
      </g>
    </svg>
  );
}

function Postmark() {
  return (
    <svg
      className="opening-postmark"
      viewBox="0 0 162 84"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <circle cx="119" cy="42" r="38" strokeWidth="2" />
      <circle cx="119" cy="42" r="33" strokeDasharray="1 2" />
      {[29, 36, 43, 50].map((y) => (
        <path
          key={y}
          d={"M2 " + y + "q14 -8 28 0t28 0t28 0"}
          strokeWidth="1.6"
        />
      ))}
      <path
        d="M101 56h37m-31 4h22m-17-4q0-18 12-30m-8 30q-1-17 8-30m0 0q-13-5-21 12 12-8 21-12-5-14-18-10 10 2 18 10 5-13 17-9-9 2-17 9 15-3 18 11-9-9-18-11 11 10 4 21 1-13-4-21Z"
        strokeWidth="1.6"
      />
    </svg>
  );
}

function GuestOpening(props: Props) {
  const { design, soundtrack, onBegin } = props;
  const [opened, setOpened] = useState(false);
  const play = useRef<(() => void) | null>(null);
  const cover = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = cover.current;
    if (!dialog || opened) return;
    // A native modal can leave nested invitation frames inert after closing
    // in Chromium. Keep the cover in the document so scrolling stays native.
    if (dialog.show) dialog.show();
    else dialog.open = true;
    dialog.querySelector("button")?.focus({ preventScroll: true });
    return () => dialog.close?.();
  }, [opened]);

  function begin() {
    const dialog = cover.current;
    if (!dialog || dialog.dataset.leaving) return;
    dialog.dataset.leaving = "true";
    // Start audio synchronously with the gesture, before the cover moves.
    play.current?.();
    onBegin?.();
    function finish() {
      if (!cover.current) return;
      cover.current.close?.();
      setOpened(true);
    }
    if (
      !dialog.animate ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      finish();
      return;
    }
    const face = dialog.querySelector(".opening-face");
    const exit = {
      noor: null,
      "all-of-us": null,
      "after-hours": "translateY(-12px)",
      "scribbled-with-love": "translateY(-24px)",
      "wedding-gazette": "translateY(-36px)",
      "contact-sheet": "translateY(28px)",
      "the-long-way": "translate(45vw,-26vh) rotate(12deg)",
      "wedding-issue": "translateX(100vw)",
      "under-the-same-sky": "translateY(-28px)",
    }[design];
    const timing = {
      duration: !exit ? 1450 : 520,
      easing: "cubic-bezier(.5,0,.2,1)",
      fill: "forwards" as const,
    };
    if (exit) face?.animate([{ transform: exit }], timing);
    void dialog
      .animate([{ opacity: 1 }, { opacity: 0 }], timing)
      .finished.then(finish, finish);
  }

  return (
    <>
      {soundtrack && (
        <BackgroundMusic
          src={soundtrack}
          activationRef={play}
          showControls={opened}
        />
      )}
      {!opened && (
        <dialog
          ref={cover}
          className="invitation-opening"
          data-design={design}
          aria-label="Wedding invitation"
          aria-modal="true"
          onKeyDown={(event) => {
            // Open Invitation is the only focusable control on the cover.
            if (event.key === "Tab") event.preventDefault();
          }}
          onCancel={(event) => event.preventDefault()}
        >
          <div className="opening-face">
            {design === "noor" && (
              <svg
                aria-hidden="true"
                className="nr-seal"
                viewBox="0 0 100 100"
                fill="none"
                stroke="currentColor"
              >
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                  <g key={angle} transform={`rotate(${angle} 50 50)`}>
                    <path d="M50 42 Q32 30 50 10 Q68 30 50 42Z M50 36V22" />
                    <circle cx="50" cy="5" r="1.6" fill="currentColor" />
                  </g>
                ))}
                <circle cx="50" cy="50" r="4" fill="currentColor" />
              </svg>
            )}
            {design === "after-hours" && (
              <div className="opening-vinyl" aria-hidden="true">
                <span>
                  {initial(props.couple.partnerOne)}
                  <i>&amp;</i>
                  {initial(props.couple.partnerTwo)}
                </span>
              </div>
            )}
            {design === "under-the-same-sky" && <Moon />}
            {design === "the-long-way" && (
              <div className="opening-print">
                <Postmark />
              </div>
            )}

            {design === "wedding-gazette" && (
              <>
                <div className="opening-masthead">The Wedding Gazette</div>
                <div className="opening-edition">
                  <span>Vol. 01</span>
                  <strong>Special Edition</strong>
                  <span>No. 01</span>
                </div>
              </>
            )}
            {design === "contact-sheet" && (
              <div className="opening-film" aria-hidden="true">
                <span>YUGMA 400</span>
                <span>35 MM</span>
              </div>
            )}
            {"couple" in props && (
              <>
                {design !== "wedding-gazette" && (
                  <p className="opening-label">The wedding of</p>
                )}
                <div
                  className="opening-names"
                  data-long={
                    Math.max(
                      props.couple.partnerOne.length,
                      props.couple.partnerTwo.length,
                    ) > 11
                  }
                >
                  <bdi>{props.couple.partnerOne}</bdi>
                  <i>&amp;</i>
                  <bdi>{props.couple.partnerTwo}</bdi>
                </div>
              </>
            )}
            <button type="button" onClick={begin}>
              {design === "contact-sheet" && (
                <svg
                  viewBox="0 0 32 32"
                  width="25"
                  height="25"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <circle cx="16" cy="16" r="14" />
                  {[0, 60, 120, 180, 240, 300].map((angle) => (
                    <path
                      key={angle}
                      transform={"rotate(" + angle + " 16 16)"}
                      d="M4.6 8L19.45 10"
                    />
                  ))}
                </svg>
              )}
              Open Invitation
              {design === "the-long-way" || design === "wedding-issue" ? (
                <svg
                  viewBox="0 0 44 16"
                  width="44"
                  height="16"
                  fill="none"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path d="M0 8h42M34 1l8 7-8 7" />
                </svg>
              ) : null}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
