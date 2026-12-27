"use client";
import Link from "next/link";
import { StudioSteps, useInlinePreview } from "./StudioSteps";
import { useGuestText } from "./useGuestText";
import { WeddingWindow, useWindow } from "./WeddingWindow";
import { weddingIssue, weddingIndex } from "@/lib/wedding";

import {
  useDeferredValue,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  DevicePreview,
  OpenCheckout,
} from "@/app/demo/[slug]/devices/DevicePreview";
import { saveGuestPhotos } from "./guest-purchase";

import { createStudioDraft } from "@/lib/studio/draft-client";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { V4Icon } from "@/components/storefront/V4Icon";
import {
  coupleSchema,
  type Couple,
  type Invitation,
} from "@/lib/invitation-schema";
import { GuestDevicePreview } from "./GuestDevicePreview";
import { GuestInvitation } from "./GuestInvitation";
import { GuestPhonePreview } from "./GuestPhonePreview";
import type { GuestPreviewDesign } from "./guest-preview-data";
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
type PreviewScenes = Partial<Record<Section, string>>;

export function GuestStudio({
  title,
  templateKey,
  hasLocalPhotos,
  namedPhotos,
  localPhotos,
  invitation,
  sections: availableSections,
  initialSection,
  draftStatus,
  issueSection,
  onInvalidPreview,
  previewScenes,
  close,
  soundAvailable = false,
  soundInitiallyEnabled = false,
  reset,
  preview,
  children,
}: {
  title: string;
  templateKey: string;
  hasLocalPhotos?: boolean;
  localPhotos?: readonly (
    import("@/lib/cover-photo").CoverPhotoSource | undefined
  )[];
  namedPhotos?: GuestPreviewDesign["photos"];
  invitation: Invitation;
  sections: readonly Section[];
  initialSection?: Section;
  draftStatus?: string;
  issueSection?: Section;
  onInvalidPreview?: () => void;
  previewScenes?: PreviewScenes;
  close: () => void;
  soundAvailable?: boolean;
  soundInitiallyEnabled?: boolean;
  reset?: () => void;
  preview: ((data: Invitation) => ReactNode) | GuestPreviewDesign;
  children: ReactNode;
}) {
  const {
    root: guestRoot,
    status: guestStatus,
    clear: clearGuest,
    change: changeGuest,
  } = useGuestText(templateKey, draftStatus !== undefined);
  const previewButton = useRef<HTMLButtonElement>(null);
  const scroll = useRef(0);
  const [section, setSection] = useState(
    initialSection ?? availableSections[0],
  );
  const bounds = useWindow();
  const wedding = weddingIndex(templateKey, invitation);
  const [dateError, setDateError] = useState("");
  const [mobileEditor, setMobileEditor] = useState(true);
  const inlinePreview = useInlinePreview();
  const [fullPreview, setFullPreview] = useState(false);
  const [sound, setSound] = useState(soundInitiallyEnabled);
  const [location, setLocation] = useState<{
    scene?: string;
    navigation: number;
  }>({ navigation: 0 });
  const [activeSrc, setActiveSrc] = useState<string>();
  const photo =
    section === "photos"
      ? (localPhotos?.find((p) => p && p.src === activeSrc) ??
        localPhotos?.find(Boolean))
      : undefined;
  function focusPhoto(target: HTMLElement) {
    const src =
      target.closest<HTMLElement>("[data-photo-src]")?.dataset.photoSrc;
    if (src) setActiveSrc(src);
  }
  const [names, setNames] = useState<Couple>();
  const liveNames = useDeferredValue(names);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstInvalid = useRef(false);
  const previewInvitation = {
    ...invitation,
    couple: liveNames ?? invitation.couple,
    music: { enabled: sound && invitation.music?.enabled !== false },
  };
  const phoneData =
    typeof preview === "function"
      ? undefined
      : {
          design: preview,
          invitation: {
            ...previewInvitation,
            music: { enabled: fullPreview && previewInvitation.music.enabled },
          },
          section,
          scene: location.scene ?? previewScenes?.[section],
          navigation: location.navigation,
        };

  function relocate(scene?: string) {
    setLocation((previous) => ({ scene, navigation: previous.navigation + 1 }));
  }

  const position = availableSections.indexOf(section);
  function select(next: Section) {
    setDateError("");
    window.scrollTo?.({ top: 0 });
    setActiveSrc(undefined);
    setSection(next);
    relocate();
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

  const uploadPhotos =
    namedPhotos &&
    Object.values(namedPhotos).some((photo) => photo?.src.startsWith("blob:"));
  async function purchase() {
    if (issueSection) return "Finish the highlighted details before checkout.";
    const issue = weddingIssue(templateKey, invitation, bounds.start);
    if (issue) return issue.message;
    const result = await createStudioDraft(
      templateKey,
      {
        ...invitation,
        couple: names ?? invitation.couple,
      },
      bounds.start,
    );
    if ("draft" in result && result.draft.templateKey === templateKey) {
      if (namedPhotos && uploadPhotos) {
        try {
          await saveGuestPhotos(result.draft, namedPhotos);
        } catch {
          return "We couldn't save your photos. Your preview is still here. Check your photos before retrying.";
        }
      }
      if (hasLocalPhotos)
        return (
          <>
            Your text is saved.{" "}
            <a
              href={`/studio/${result.draft.id}`}
              target="_blank"
              rel="noopener"
            >
              Add your local photos in Studio
            </a>{" "}
            before paying. Keep this preview open.
          </>
        );
      return <OpenCheckout href={`/checkout/${result.draft.id}`} />;
    }
    if ("status" in result) {
      if (result.status === 401)
        return (
          <>
            <a href="/sign-in?next=%2Fstudio" target="_blank" rel="noopener">
              Sign in
            </a>{" "}
            in the new tab, then return here and select Purchase Now again.
          </>
        );
      if (result.issues?.length) return result.issues[0].message;
    }
    return "Checkout is unavailable for this template right now. Your edits are still here.";
  }

  return (
    <WeddingWindow.Provider
      value={{
        ...bounds,
        index: wedding,
        id: invitation.events[wedding]?.id,
        zone: invitation.timeZone,
      }}
    >
      {fullPreview && (
        <DevicePreview
          name={title}
          personalized={{
            backLabel: "Back to editing",
            back: () => {
              setFullPreview(false);
              requestAnimationFrame(() => {
                previewButton.current?.focus({ preventScroll: true });
                if (window.scrollY !== scroll.current)
                  window.scrollTo(0, scroll.current);
              });
            },
            purchase,
            content: (
              <div id="guest-invitation">
                <DemoWatermark mode="personalized" />
                {typeof preview === "function"
                  ? preview(previewInvitation)
                  : phoneData && <GuestInvitation {...phoneData} full />}
              </div>
            ),
            hint: uploadPhotos
              ? "Purchase Now saves your edits and selected photos to a private draft."
              : undefined,
          }}
        />
      )}
      <div hidden={fullPreview}>
        <StudioFrame
          id="preview-editor"
          title={title}
          editor
          back={
            <Link
              className="yv4-button"
              href="/templates"
              onClick={(e) => {
                if (
                  hasLocalPhotos &&
                  !window.confirm(
                    "Leave the editor? Photos on this page will be lost.",
                  )
                )
                  e.preventDefault();
              }}
            >
              <V4Icon name="back" size={16} /> Templates
            </Link>
          }
        >
          <div className="ux-guest-studio" data-preview={fullPreview}>
            <div className="ux-studio-toolbar ux-guest-toolbar">
              <p role="status">{draftStatus ?? guestStatus}</p>
              <details className="studio-options">
                <summary aria-label="Editor options">•••</summary>
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        !hasLocalPhotos ||
                        window.confirm(
                          "Leave the editor? Photos on this page will be lost.",
                        )
                      )
                        close();
                    }}
                  >
                    Back to demo
                  </button>
                  {reset && (
                    <button
                      type="button"
                      className="yv4-button"
                      onClick={() => {
                        if (
                          !window.confirm(
                            "Reset this invitation? Your edits and photos will be cleared.",
                          )
                        )
                          return;
                        clearGuest();
                        setNames(undefined);
                        reset();
                        relocate();
                      }}
                    >
                      Reset to Sample
                    </button>
                  )}
                </div>
              </details>
              <button
                className="yv4-button yv4-button--solid"
                type="button"
                ref={previewButton}
                onClick={() => {
                  if (issueSection) {
                    onInvalidPreview?.();
                    select(issueSection);
                    setDateError(
                      "Complete the highlighted details to preview your invitation.",
                    );
                    return;
                  }
                  const issue = weddingIssue(
                    templateKey,
                    invitation,
                    bounds.start,
                  );
                  setDateError(issue?.message ?? "");
                  if (issue) return;
                  scroll.current = window.scrollY;

                  setFullPreview(true);
                  if (window.scrollY) window.scrollTo(0, 0);
                }}
              >
                Preview
              </button>
            </div>
            <div
              className="studio-workspace ux-studio-workspace"
              data-mobile-editor={mobileEditor}
              data-section={section}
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
                      {issueSection === key && " •"}
                      <small>{sections[key][1]}</small>
                    </span>
                    <V4Icon name="arrow" size={16} />
                  </button>
                ))}
              </nav>
              <section
                className="ux-studio-edit"
                data-guest-section={section}
                ref={guestRoot}
                onInput={updateNames}
                onPointerDown={(event) =>
                  focusPhoto(event.target as HTMLElement)
                }
                onFocus={(event) => {
                  focusPhoto(event.target);
                  const scene = event.target.closest<HTMLElement>(
                    "[data-preview-scene]",
                  )?.dataset.previewScene;
                  if (scene && scene !== location.scene) relocate(scene);
                }}
                onChange={(event) => {
                  changeGuest(event);
                  if (
                    event.target instanceof HTMLInputElement &&
                    event.target.type === "file"
                  )
                    setActiveSrc(undefined);
                  else focusPhoto(event.target as HTMLElement);
                  if (
                    !(event.target instanceof HTMLInputElement) ||
                    event.target.type !== "file"
                  )
                    return;
                  const scene = event.target.closest<HTMLElement>(
                    "[data-preview-scene]",
                  )?.dataset.previewScene;
                  if (scene) relocate(scene);
                }}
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
                  relocate();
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
                <p className="studio-location">
                  Section {position + 1} of {availableSections.length}
                </p>
                <h2 className="ux-editor-heading" tabIndex={-1} ref={heading}>
                  {sections[section][0]}
                </h2>
                {dateError && (
                  <p className="studio-error" role="alert">
                    {dateError}
                  </p>
                )}
                {children}
                <StudioSteps
                  items={availableSections.map((id) => ({
                    id,
                    label: sections[id][0],
                  }))}
                  current={section}
                  choose={(i) => select(availableSections[i])}
                  review={() => previewButton.current?.click()}
                />
              </section>
              {inlinePreview && !fullPreview && (
                <section
                  className="studio-live"
                  aria-label="Live invitation preview"
                >
                  <h2>Invitation preview</h2>
                  {soundAvailable && !phoneData && (
                    <button
                      type="button"
                      className="yv4-button ux-guest-sound"
                      aria-pressed={sound}
                      onClick={() => setSound(!sound)}
                    >
                      Preview sound
                    </button>
                  )}
                  {phoneData ? (
                    <GuestPhonePreview title={title} data={phoneData} />
                  ) : (
                    <GuestDevicePreview
                      photo={photo}
                      title={title}
                      templateKey={templateKey}
                      section={section}
                      scene={location.scene ?? previewScenes?.[section]}
                      navigation={location.navigation}
                    >
                      {typeof preview === "function"
                        ? preview(previewInvitation)
                        : null}
                    </GuestDevicePreview>
                  )}
                </section>
              )}
            </div>
          </div>
        </StudioFrame>
      </div>
    </WeddingWindow.Provider>
  );
}
