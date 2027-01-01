"use client";
import {
  mazhaHouseNamesSchema,
  weddingStorySchema,
} from "@/lib/invitation-schema";
import { StoryFields } from "./StoryFields";
import { localEventTime, resolveEventStart } from "@/lib/preview-invitation";
import { useEffect, useMemo } from "react";

import Link from "next/link";
import { sharedRsvpDesigns } from "@/lib/rsvp/designs";
import { MazhaRsvp } from "@/templates/mazha/MazhaRsvp";
import "@/invitations/renderer/shared-rsvp.css";
import { StudioMusic } from "./StudioMusic";
import { BackgroundMusic } from "@/invitations/renderer/BackgroundMusic";
import { StudioSteps, useInlinePreview } from "./StudioSteps";
import { useGuestText } from "./useGuestText";
import { WeddingWindow, useWindow } from "./WeddingWindow";
import { chooseCeremony, weddingIssue, weddingIndex } from "@/lib/wedding";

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

import { photoSection, orderSections } from "./photo-layout";
const sections = {
  couple: ["Couple details", "Partner names"],
  content: ["Invitation content", "Cover and personal messages"],
  celebrations: ["Celebrations", "Ceremonies and venues"],
  venue: ["Venue details", "Addresses and directions"],
  photos: ["Photo gallery", "Photographs and placement"],
  rsvp: ["RSVP", "Guest response options"],

  music: ["Music", "Invitation playback"],
} as const;

type Section = keyof typeof sections;
type PreviewScenes = Partial<Record<Section, string>>;

export function GuestStudio({
  title,
  templateKey,
  hasLocalPhotos,
  namedPhotos,
  album,
  localPhotos,
  invitation: original,
  sections: baseSections,
  initialSection,
  draftStatus,
  issueSection,
  onInvalidPreview,
  previewScenes,
  soundAvailable = false,
  soundInitiallyEnabled = true,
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
  album?: Parameters<typeof saveGuestPhotos>[3];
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
  const gallery = photoSection(templateKey);
  const availableSections = orderSections<Section>([
    ...baseSections,
    "rsvp",
    "music",
  ]);
  function sectionTitle(key: Section) {
    return key === "photos" && gallery ? gallery : sections[key][0];
  }
  const key = "yugma:preferences:v1:" + templateKey;
  type Preferences = {
    replies?: boolean;
    ceremony?: string;
    weddingStory?: Invitation["weddingStory"];
    houseNames?: NonNullable<Invitation["mazha"]>["houseNames"];
  };
  const [prefs, setPrefs] = useState<Preferences>({});
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(key) ?? "{}");
        setPrefs({
          weddingStory: weddingStorySchema.safeParse(saved.weddingStory).data,
          houseNames: mazhaHouseNamesSchema.safeParse(saved.houseNames).data,
          ceremony:
            typeof saved.ceremony === "string" ? saved.ceremony : undefined,
          replies:
            typeof saved.replies === "boolean" ? saved.replies : undefined,
        });
      } catch {
        /* Session storage can be blocked. */
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [key]);
  function savePrefs(next: Preferences) {
    setPrefs(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      setDateError("Settings apply on this page only.");
    }
  }
  const zone = "Asia/Kolkata";
  const { invitation, zoneError } = useMemo(() => {
    let zoneError = "";
    function adjust(iso: string) {
      const result = resolveEventStart(
        localEventTime(iso, original.timeZone),
        zone,
      );
      if ("error" in result) {
        zoneError = result.error;
        return iso;
      }
      return result.startsAt;
    }
    const events =
      zone === original.timeZone
        ? original.events
        : original.events.map((e) => ({
            ...e,
            startsAt: adjust(e.startsAt),
            ...(e.endsAt ? { endsAt: adjust(e.endsAt) } : {}),
          }));
    const invitation = {
      ...original,
      ...(original.mazha?.edition === "backwaters" &&
        prefs.houseNames && {
          mazha: {
            ...original.mazha,
            houseNames: mazhaHouseNamesSchema.parse(prefs.houseNames),
          },
        }),
      ...(prefs.weddingStory && {
        weddingStory: weddingStorySchema.parse(prefs.weddingStory),
      }),
      events,
      timeZone: zone,
      ...(prefs.replies === undefined
        ? {}
        : { rsvp: { enabled: prefs.replies } }),
    };
    return {
      invitation: prefs.ceremony
        ? chooseCeremony(templateKey, invitation, prefs.ceremony)
        : invitation,
      zoneError,
    };
  }, [
    original,
    zone,
    prefs.replies,
    prefs.ceremony,
    prefs.weddingStory,
    prefs.houseNames,
    templateKey,
  ]);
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
  const [sound, setSound] = useState(
    original.music?.enabled ?? soundInitiallyEnabled,
  );
  const [musicBusy, setMusicBusy] = useState(false);
  const [localTrack, setLocalTrack] = useState<{ file: File; src: string }>();
  const [useUpload, setUseUpload] = useState(false);
  useEffect(
    () => () => {
      if (localTrack) URL.revokeObjectURL(localTrack.src);
    },
    [localTrack],
  );
  const custom = sound && useUpload ? localTrack : undefined;
  const [location, setLocation] = useState<{
    scene?: string;
    navigation: number;
  }>({ navigation: 0 });
  const [activeSrc, setActiveSrc] = useState<string>();
  const photo = activeSrc
    ? localPhotos?.find((p) => p?.src === activeSrc)
    : undefined;
  function focusPhoto(target: HTMLElement) {
    const src =
      target.closest<HTMLElement>("[data-photo-src]")?.dataset.photoSrc;
    setActiveSrc(src);
  }
  const [names, setNames] = useState<Couple>();
  const liveNames = useDeferredValue(names);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstInvalid = useRef(false);
  const previewInvitation = {
    ...invitation,
    couple: liveNames ?? invitation.couple,
    music: { enabled: sound && !custom },
  };
  const sharedReply = sharedRsvpDesigns.includes(templateKey) &&
    invitation.rsvp?.enabled && (
      <section className="studio-rsvp" aria-label="RSVP">
        <div>
          <p>RSVP</p>
          <h2>Will you join us?</h2>
          <MazhaRsvp />
        </div>
      </section>
    );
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
    (album && Object.keys(album).length > 0) ||
    (namedPhotos &&
      Object.values(namedPhotos).some((photo) =>
        photo?.src.startsWith("blob:"),
      ));
  async function purchase() {
    if (zoneError) return zoneError;
    if (issueSection) return "Finish the highlighted details before checkout.";
    const issue = weddingIssue(templateKey, invitation, bounds.start);
    if (issue) return issue.message;
    const result = await createStudioDraft(
      templateKey,
      {
        ...invitation,
        couple: names ?? invitation.couple,
        music: { enabled: sound },
      },
      bounds.start,
    );
    if ("draft" in result && result.draft.templateKey === templateKey) {
      if (uploadPhotos || custom) {
        try {
          await saveGuestPhotos(
            result.draft,
            namedPhotos ?? {},
            custom?.file,
            album,
          );
        } catch {
          return "We couldn't save your media. Your preview is still here. Check the files and try again.";
        }
      }
      if (hasLocalPhotos && !album)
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
                {custom && <BackgroundMusic src={custom.src} />}
                {sharedReply}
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

              <button
                className="yv4-button yv4-button--solid"
                type="button"
                ref={previewButton}
                disabled={musicBusy}
                onClick={() => {
                  if (zoneError) {
                    select("celebrations");
                    setDateError(zoneError);
                    return;
                  }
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
                      {sectionTitle(key)}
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
                  ) {
                    const field =
                      event.target.closest<HTMLElement>("[data-photo-src]");
                    requestAnimationFrame(() =>
                      setActiveSrc(field?.dataset.photoSrc),
                    );
                  } else focusPhoto(event.target as HTMLElement);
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
                  {sectionTitle(section)}
                </h2>
                {dateError && (
                  <p className="studio-error" role="alert">
                    {dateError}
                  </p>
                )}
                {section === "celebrations" &&
                  !["baptism", "temple-vows"].includes(templateKey) &&
                  invitation.events.length > 1 && (
                    <label className="studio-field">
                      Primary wedding ceremony
                      <select
                        value={invitation.events[wedding]?.id}
                        onChange={(e) =>
                          savePrefs({
                            ...prefs,
                            ceremony: e.currentTarget.value,
                          })
                        }
                      >
                        {invitation.events.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.title}
                          </option>
                        ))}
                      </select>
                      <small>
                        The cover and countdown use this ceremony. Its date also
                        determines when editing and guest access end.
                      </small>
                    </label>
                  )}
                {section === "celebrations" && (
                  <p className="text-sm">
                    Times in{" "}
                    {zone === "Asia/Kolkata" ? "India Standard Time" : zone}
                  </p>
                )}
                <div
                  className="studio-original-fields"
                  hidden={section === "rsvp" || section === "music"}
                >
                  {children}
                </div>
                {section === "couple" && templateKey !== "baptism" && (
                  <StoryFields
                    template={templateKey}
                    couple={previewInvitation.couple}
                    value={prefs.weddingStory ?? original.weddingStory}
                    houseNames={prefs.houseNames ?? original.mazha?.houseNames}
                    onHouseNamesChange={
                      templateKey === "mazha" &&
                      original.mazha?.edition === "backwaters"
                        ? (houseNames) => savePrefs({ ...prefs, houseNames })
                        : undefined
                    }
                    onChange={(weddingStory) =>
                      savePrefs({ ...prefs, weddingStory })
                    }
                  />
                )}
                {section === "music" && (
                  <StudioMusic
                    local={{
                      file: localTrack?.file,
                      select: (file) =>
                        setLocalTrack({ file, src: URL.createObjectURL(file) }),
                    }}
                    available
                    disabled={musicBusy}
                    trackUpload={setMusicBusy}
                    music={{ enabled: sound, useUpload }}
                    change={(next) => {
                      setSound(next.enabled);
                      setUseUpload(!!next.useUpload);
                    }}
                  />
                )}
                {section === "rsvp" && (
                  <div className="ux-guest-field-group">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={invitation.rsvp?.enabled ?? false}
                        onChange={(e) =>
                          savePrefs({
                            ...prefs,
                            replies: e.currentTarget.checked,
                          })
                        }
                      />
                      Accept RSVP responses on the published invitation
                    </label>
                    <p className="text-sm">
                      In Studio, open RSVP responses from All or Published to
                      see your private guest list, messages and headcount. Only
                      you can see the replies.
                    </p>
                  </div>
                )}
                {reset && section !== "music" && section !== "rsvp" && (
                  <button
                    type="button"
                    className="studio-reset"
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Reset this invitation? Your edits and photos will be cleared.",
                        )
                      )
                        return;
                      clearGuest();
                      setLocalTrack(undefined);
                      setSound(
                        original.music?.enabled ?? soundInitiallyEnabled,
                      );
                      setUseUpload(false);
                      savePrefs({});
                      setNames(undefined);
                      reset();
                      relocate();
                    }}
                  >
                    Reset to Sample
                  </button>
                )}
                <StudioSteps
                  items={availableSections.map((id) => ({
                    id,
                    label: sectionTitle(id),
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
                  {soundAvailable && !phoneData && !localTrack && (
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
                      {sharedReply}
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
