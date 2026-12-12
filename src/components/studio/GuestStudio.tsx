"use client";

import {
  useDeferredValue,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { V4Icon } from "@/components/storefront/V4Icon";
import {
  coupleSchema,
  type Couple,
  type Invitation,
} from "@/lib/invitation-schema";
import { StudioPreviewScenes } from "./StudioPreviewScenes";
import { StudioFrame } from "./StudioFrame";
import "./guest-studio.css";

const sections = {
  couple: ["Couple details", "Partner names"],
  content: ["Invitation content", "Cover and personal messages"],
  celebrations: ["Celebrations", "Ceremonies and venues"],
  venue: ["Venue details", "Addresses and directions"],
  photos: ["Photo gallery", "Photographs and placement"],
  music: ["Music", "Invitation playback"],
} as const;

type Section = keyof typeof sections;

export function GuestStudio({
  title,
  invitation,
  sections: availableSections,
  initialSection,
  close,
  soundAvailable = false,
  reset,
  preview,
  children,
}: {
  title: string;
  invitation: Invitation;
  sections: readonly Section[];
  initialSection?: Section;
  close: () => void;
  soundAvailable?: boolean;
  reset?: () => void;
  preview: (data: Invitation) => ReactNode;
  children: ReactNode;
}) {
  const [section, setSection] = useState(
    initialSection ?? availableSections[0],
  );
  const [mobileEditor, setMobileEditor] = useState(!!initialSection);
  const [fullPreview, setFullPreview] = useState(false);
  const [wide, setWide] = useState(false);
  const [sound, setSound] = useState(false);
  const [names, setNames] = useState<Couple>();
  const liveNames = useDeferredValue(names);
  const viewer = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstInvalid = useRef(false);

  function select(next: Section) {
    setSection(next);
    setMobileEditor(true);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function updateNames(event: FormEvent<HTMLElement>) {
    const field = event.target;
    if (!(field instanceof HTMLInputElement)) return;
    if (
      ![
        "partnerOne",
        "partnerTwo",
        "studio-couple-partnerOne",
        "studio-couple-partnerTwo",
      ].some((key) => key === field.name || key === field.id)
    )
      return;
    const first = event.currentTarget.querySelector<HTMLInputElement>(
      'input[name="partnerOne"], #studio-couple-partnerOne',
    );
    const second = event.currentTarget.querySelector<HTMLInputElement>(
      'input[name="partnerTwo"], #studio-couple-partnerTwo',
    );
    const result = coupleSchema.safeParse({
      ...invitation.couple,
      partnerOne: first?.value,
      partnerTwo: second?.value,
    });
    setNames(result.success ? result.data : undefined);
  }

  return (
    <StudioFrame
      id="preview-editor"
      title={title}
      editor
      back={
        <button className="yv4-button" type="button" onClick={close}>
          <V4Icon name="back" size={16} /> Back to demo
        </button>
      }
    >
      <div className="ux-guest-studio" data-preview={fullPreview}>
        <div className="ux-studio-toolbar ux-guest-toolbar">
          <p>Temporary preview · Edits and photos stay on this page.</p>
          {reset && (
            <button
              type="button"
              className="yv4-button"
              onClick={() => {
                setNames(undefined);
                reset();
              }}
            >
              Reset to Sample
            </button>
          )}
          <button
            className="yv4-button yv4-button--solid"
            type="button"
            aria-expanded={fullPreview}
            aria-controls="guest-invitation"
            onClick={() => {
              setFullPreview(!fullPreview);
              if (!fullPreview)
                requestAnimationFrame(() => viewer.current?.focus());
            }}
          >
            {fullPreview ? "Back to editing" : "Preview"}
          </button>
        </div>
        <DemoWatermark mode="personalized" />
        <div
          className="studio-workspace ux-studio-workspace"
          data-mobile-editor={mobileEditor}
        >
          <nav
            className="studio-sections ux-editor-sections"
            aria-label="Invitation sections"
          >
            {availableSections.map((key) => (
              <button
                key={key}
                type="button"
                aria-current={section === key ? "true" : undefined}
                onClick={() => select(key)}
              >
                <span>
                  {sections[key][0]}
                  <small>{sections[key][1]}</small>
                </span>
                <V4Icon name="arrow" size={16} />
              </button>
            ))}
          </nav>
          <section
            className="studio-live"
            data-width={wide ? "wide" : "phone"}
            aria-label="Live invitation preview"
          >
            <h2>Invitation preview</h2>
            {!fullPreview && (
              <div className="ux-preview-widths">
                <button
                  type="button"
                  className="yv4-button"
                  aria-pressed={!wide}
                  onClick={() => setWide(false)}
                >
                  Phone
                </button>
                <button
                  type="button"
                  className="yv4-button"
                  aria-pressed={wide}
                  onClick={() => setWide(true)}
                >
                  Wide
                </button>
              </div>
            )}
            {soundAvailable && (
              <button
                type="button"
                className="yv4-button ux-guest-sound"
                aria-pressed={sound}
                onClick={() => setSound(!sound)}
              >
                Preview sound
              </button>
            )}
            <StudioPreviewScenes viewer={viewer} contained />
            <div
              id="guest-invitation"
              ref={viewer}
              className="ux-guest-invitation"
              tabIndex={-1}
            >
              {preview({
                ...invitation,
                couple: liveNames ?? invitation.couple,
                music: {
                  enabled: sound && invitation.music?.enabled !== false,
                },
              })}
            </div>
          </section>
          <section
            className="ux-studio-edit"
            data-guest-section={section}
            onInput={updateNames}
            onInvalidCapture={(event) => {
              const field = event.target as HTMLElement;
              const panels = field
                .closest<HTMLElement>("[data-guest-panel]")
                ?.dataset.guestPanel?.split(" ");
              if (
                !panels ||
                firstInvalid.current ||
                field.getClientRects().length
              )
                return;
              firstInvalid.current = true;
              setSection(
                (field.closest("[data-venue-only]")
                  ? "venue"
                  : panels[0]) as Section,
              );
              setMobileEditor(true);
              requestAnimationFrame(() => {
                field.focus();
                if (
                  field instanceof HTMLInputElement ||
                  field instanceof HTMLTextAreaElement
                )
                  field.reportValidity();
                firstInvalid.current = false;
              });
            }}
          >
            <button
              type="button"
              className="yv4-button ux-editor-back"
              onClick={() => {
                setMobileEditor(false);
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLElement>(
                      ".ux-guest-studio .ux-editor-sections [aria-current]",
                    )
                    ?.focus(),
                );
              }}
            >
              <V4Icon name="back" size={16} /> All sections
            </button>
            <h2 className="ux-editor-heading" tabIndex={-1} ref={heading}>
              {sections[section][0]}
            </h2>
            {children}
          </section>
        </div>
      </div>
    </StudioFrame>
  );
}
