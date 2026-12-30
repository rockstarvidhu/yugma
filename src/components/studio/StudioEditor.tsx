"use client";
import {
  MAX_ORIGINAL_PHOTO_MB,
  MAX_ORIGINAL_PHOTO_MEGAPIXELS,
} from "@/lib/media/contract";
import { followSection, PhoneSectionProvider } from "./phoneNavigation";
import { WeddingWindow, useWindow } from "./WeddingWindow";
import { weddingIssue, weddingIndex } from "@/lib/wedding";

import Link from "next/link";

import { V4Icon } from "@/components/storefront/V4Icon";
import {
  memo,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui/Button";
import { BAPTISM_ID, baptismCopyFields } from "@/templates/baptism/content";
import { StudioSteps, useInlinePreview } from "./StudioSteps";
import { GuestDevicePreview } from "./GuestDevicePreview";
import { StudioMusic } from "./StudioMusic";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import { NoorFields } from "@/templates/noor/NoorFields";
import { templateRegistry } from "@/templates/registry";
import {
  TERRACE_PHOTO_LABELS,
  THE_TERRACE_ID,
} from "@/templates/the-terrace/content";
import {
  MAZHA_ID,
  mazhaMotifLabels,
  riverMotifLabels,
} from "@/templates/mazha/content";
import { TEMPLE_ID } from "@/templates/temple-vows/content";
import { TempleFields } from "@/templates/temple-vows/TempleFields";
import {
  NAYANAKAVYA_ID,
  entreNousPhotoLabels,
} from "@/templates/entre-nous/content";
import { TempleProgrammeEditor } from "@/templates/temple-vows/TempleProgrammeEditor";
import { TerraceFields } from "@/templates/the-terrace/TerraceFields";
import { VOW_IN_VELVET_ID } from "@/templates/vow-in-velvet/content";
import {
  MAX_EVENTS,
  MAX_TEMPLE_EVENT_FLOWS,
  entreNousPhotoSlots,
  type Invitation,
  type InvitationDraft,
} from "@/lib/invitation-schema";
import type { Draft } from "@/lib/drafts/contract";
import { localEventTime } from "@/lib/preview-invitation";
import {
  getStudioDraft,
  saveStudioDraft,
  type FieldIssue,
} from "@/lib/studio/draft-client";
import {
  prepareStudioPreview,
  phoneInvitation,
  readEditorSnapshot,
  type DateFields,
  type DraftEvent,
} from "@/lib/studio/draft-fields";
import { StudioShell } from "./StudioShell";
import { DevicePreview } from "@/app/demo/[slug]/devices/DevicePreview";

import { CartButton } from "@/components/account/CartButton";

import type { AccountHeaderData } from "@/lib/account/model";
import { SharingPreview } from "./SharingPreview";
import { StudioField } from "./StudioField";
import { AddCelebration } from "./AddCelebration";
import { StudioEventFields } from "./StudioEventFields";
import { ScribbledFields } from "./ScribbledFields";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import {
  orderSections,
  movePhotos,
  placed,
  setPhoto,
  namedPanel,
} from "./photo-layout";
import { reconcileDraft } from "@/lib/studio/reconcile-draft";
import { photoRequirements } from "./photo-requirements";
import { previewFrames } from "./preview-frames";
import { PersonaliseSteps, InvitationReview } from "./PersonaliseSteps";
import "./personalise.css";
import { StudioPhoto } from "./StudioPhoto";

type Problem = {
  message: string;
  status?: number;
  issues?: FieldIssue[];
  signIn?: boolean;
};

function requestProblem(status: number, issues?: FieldIssue[]): Problem {
  switch (status) {
    case 400:
    case 422:
      return {
        status,
        message: "Check the highlighted details and try again.",
        issues,
      };
    case 401:
      return {
        status,
        message:
          "Your session has ended. Sign in again before saving. Your edits are still here.",
      };
    case 404:
      return {
        status,
        message:
          "This draft is unavailable. Your edits are still visible, but this draft cannot be saved.",
      };
    case 409:
      return {
        status,
        message:
          "This draft changed in another session. Your edits are still here. Load the latest saved copy before editing it again.",
      };
    case 413:
      return {
        status,
        message:
          "This draft is too large. Shorten the text or remove details, then try again. Your edits are still here.",
      };
    default:
      return {
        status,
        message:
          "We couldn’t confirm the save. Your edits are still here. Try again.",
      };
  }
}

const LiveInvitation = memo(InvitationRenderer);

export function StudioEditor({
  initialDraft,
  startInPreview = false,
  published = false,
  account,
  cartDismissed = false,
  templateName,
  checkoutUrl,
  checkoutLabel = "Test checkout",
  mediaAvailable = false,

  localSoundtrack = false,
}: {
  initialDraft: Draft;
  startInPreview?: boolean;
  published?: boolean;
  account?: AccountHeaderData;
  cartDismissed?: boolean;
  templateName: string;
  checkoutUrl?: string;
  checkoutLabel?: string;
  mediaAvailable?: boolean;
  localSoundtrack?: boolean;
}) {
  const [saved, setSaved] = useState(initialDraft);
  const [draft, setDraft] = useState<InvitationDraft>({
    ...initialDraft.data,
    timeZone: "Asia/Kolkata",
  });
  const [dates, setDates] = useState<DateFields>({});
  const [endDates, setEndDates] = useState<DateFields>({});
  const [pins, setPins] = useState<DateFields>({});
  const kalyani = saved.templateKey === "kalyani";
  const scrapbook = kalyani || saved.templateKey === "scribbled-with-love";
  const terrace = saved.templateKey === THE_TERRACE_ID;
  const velvet = saved.templateKey === VOW_IN_VELVET_ID;
  const baptism = saved.templateKey === BAPTISM_ID;
  const entreNous = saved.templateKey === NAYANAKAVYA_ID;
  const temple = saved.templateKey === TEMPLE_ID;
  const issue = saved.templateKey === "wedding-issue";
  const sheet = issue || saved.templateKey === "contact-sheet";
  const road = saved.templateKey === "the-long-way";
  const sky = saved.templateKey === "under-the-same-sky";
  const hours = saved.templateKey === "after-hours";
  const gazette = saved.templateKey === "wedding-gazette";
  const album =
    gazette || hours || sky || sheet || saved.templateKey === "all-of-us";
  const noor = saved.templateKey === "noor";
  const mazha = saved.templateKey === MAZHA_ID;
  const mazhaMusicPosition = useRef(0);
  const key = saved.templateKey;
  const story = mazha && draft.mazha?.edition === "backwaters";
  const design = templateRegistry.get(saved.templateKey);
  const {
    requirePhotos,
    requiredCover,
    requiredGallery,
    missingPhotos,
    plan,
    coverPanel,
    galleryPlan,
    gallery,
    photoSlots,
    galleryTitle,
  } = photoRequirements(key, draft, mediaAvailable);
  function placement(field?: string) {
    if (field === "coverImage") return album ? plan[0] : undefined;
    if (field === "issueVenue") return { panel: "venue", scene: "#venue" };
    if (field?.startsWith("gallery."))
      return galleryPlan[Number(field.split(".")[1])];
  }
  const inlinePreview = useInlinePreview();
  const [section, setSection] = useState<string>();
  const soundtrack = design?.defaultSoundtrack;
  const [photoTarget, setPhotoTarget] = useState<{
    field: string;
    source?: CoverPhotoSource;
  }>();
  function targetPhoto(
    field: string,
    source?: CoverPhotoSource,
    complete = false,
  ) {
    setPhotoTarget((previous) =>
      complete && previous?.field !== field ? previous : { field, source },
    );
  }
  const [navigation, navigate] = useState(0);
  const availableSections = [
    {
      id: "couple",
      label: baptism ? "Baby and parents" : "Couple details",
      icon: "users",
    },
    {
      id: "content",
      label: "Invitation content",
      icon: "edit",
    },
    {
      id: "celebrations",
      label: baptism ? "Baptism ceremony" : "Celebrations",
      icon: "calendar",
    },
    {
      id: "venue",
      label: "Venue details",
      icon: "pin",
    },
    ...(mediaAvailable
      ? [
          {
            id: "photos",
            label: galleryTitle ?? "Photos",
            icon: "photo",
          },
        ]
      : []),
    {
      id: "rsvp",
      label: "RSVP",
      icon: "receipt",
    },
    ...(soundtrack
      ? [
          {
            id: "music",
            label: "Music",
            icon: "play",
          },
        ]
      : []),
  ];
  const sections = orderSections(availableSections.map((s) => s.id)).map((id) =>
    availableSections.find((s) => s.id === id)!,
  );
  const activeSection = section ?? "couple";

  const [hosts, setHosts] = useState(initialDraft.data.hosts?.join("\n") ?? "");
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const [reviewSection, setReviewSection] = useState("couple");
  const focusInvalid = useRef(false);
  const [navigationErrors, setNavigationErrors] = useState<
    Record<string, string>
  >({});
  function choose(id: string) {
    if (id === activeSection || !canContinue(id)) return false;
    setPhotoTarget(undefined);
    setSection(id);
    setReviewSection("couple");
    navigate((n) => n + 1);
    if (window.scrollY) window.scrollTo({ top: 0 });
    return true;
  }
  const lastScroll = useRef(0);
  const [busy, setBusy] = useState<"save" | "reload" | "auto">();
  const [lastAutoSave, setLastAutoSave] = useState<string>();
  const [celebration, setCelebration] = useState<{ event?: DraftEvent }>();
  const [paused, setPaused] = useState(false);
  const backgroundError = useRef(false);
  const [notice, setNotice] = useState("");
  const [photoUploads, setPhotoUploads] = useState(0);
  const [musicUploading, setMusicUploading] = useState(false);
  const mediaBusy = photoUploads > 0 || musicUploading;
  function trackPhotoUpload(running: boolean) {
    setPhotoUploads((count) => count + (running ? 1 : -1));
  }
  const [problem, setProblem] = useState<Problem>();
  const [confirmReload, setConfirmReload] = useState(false);
  const [preview, setPreview] = useState<
    | {
        invitation: Invitation;
        skipped: number;
        section?: string;
      }
    | undefined
  >(() => {
    if (!startInPreview) return;
    const initial = prepareStudioPreview(initialDraft.data);
    return initial.invitation
      ? { invitation: initial.invitation, skipped: initial.skipped }
      : undefined;
  });
  const running = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  // Guest preview unmounts the editor, so restore focus using the trigger’s stable ID.
  const previewButtonId = useRef("");
  const eventHeading = useRef<HTMLHeadingElement>(null);
  const newEvent = useRef<string | null>(null);
  const restoreFocus = useRef(false);
  const savedHostsText = saved.data.hosts?.join("\n") ?? "";
  // Reuse draft JSON for dirty checks and autosave, including date-only edits.
  const draftText = useMemo(() => JSON.stringify(draft), [draft]);
  const savedText = useMemo(
    () => JSON.stringify({ ...saved.data, timeZone: "Asia/Kolkata" }),
    [saved.data],
  );
  const fields = useMemo(
    () => draftText + JSON.stringify([dates, endDates, pins, hosts]),
    [draftText, dates, endDates, pins, hosts],
  );
  const latestFields = useRef(fields);
  const retrying = useRef(false);
  useEffect(() => {
    latestFields.current = fields;
  }, [fields]);
  const draftChanged = draftText !== savedText;
  const dirty =
    lastAutoSave !== undefined
      ? fields !== lastAutoSave
      : draftChanged ||
        Object.keys(dates).length > 0 ||
        Object.keys(endDates).length > 0 ||
        Object.keys(pins).length > 0 ||
        hosts !== savedHostsText;
  const signIn = `/sign-in?next=${encodeURIComponent(`/studio/${saved.id}`)}`;

  const bounds = useWindow(initialDraft.startedOn);
  const wedding = weddingIndex(saved.templateKey, draft);
  const displayZone = "Asia/Kolkata";
  const fieldErrors: Record<string, string> = {
    ...Object.fromEntries(
      (problem?.issues ?? []).map(({ path, message }) => [
        path.replace(/^data\./, ""),
        message,
      ]),
    ),
    ...navigationErrors,
  };

  useEffect(() => {
    if (!dirty && !mediaBusy && busy !== "auto") return;
    function protect(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty, mediaBusy, busy]);

  useEffect(() => {
    if (problem && !backgroundError.current) errorRef.current?.focus();
  }, [problem]);
  useEffect(() => {
    if (section && !errorRef.current)
      panelHeading.current?.focus({ preventScroll: true });
  }, [section]);
  useEffect(() => {
    if (preview) {
      if (window.scrollY) window.scrollTo({ top: 0 });
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      document
        .getElementById(previewButtonId.current)
        ?.focus({ preventScroll: true });
      if (window.scrollY !== lastScroll.current)
        window.scrollTo({ top: lastScroll.current });
    }
  }, [preview]);

  useEffect(() => {
    if (!newEvent.current) return;
    const index =
      draft.events?.findIndex(({ id }) => id === newEvent.current) ?? -1;
    if (index >= 0) {
      newEvent.current = null;
      document.getElementById(`studio-events-${index}-title`)?.focus();
    }
  }, [draft.events]);

  function markEdited() {
    setNavigationErrors((current) =>
      Object.keys(current).some(
        (path) =>
          path === "coverImage" ||
          path.startsWith("gallery.") ||
          path.includes(".photos."),
      )
        ? {}
        : current,
    );
    setPaused(false);
    setNotice("");
    setProblem((current) => {
      if (
        !current ||
        current.status === undefined ||
        current.status === 400 ||
        current.status === 422
      )
        return undefined;
      return current;
    });
  }

  function update(patch: Partial<InvitationDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    markEdited();
  }

  function updateEvent(id: string, patch: Partial<DraftEvent>) {
    setDraft((current) => ({
      ...current,
      events: current.events?.length
        ? current.events.map((event) =>
            event.id === id ? { ...event, ...patch } : event,
          )
        : [{ ...defaultEvent, ...patch }],
    }));
    markEdited();
  }

  function withEvents(
    current: InvitationDraft,
    events: NonNullable<InvitationDraft["events"]>,
  ) {
    if (
      !current.gallery ||
      !["after-hours", "contact-sheet", "wedding-issue", "all-of-us"].includes(
        key,
      )
    )
      return { ...current, events };
    const move = movePhotos(
      key,
      (current.events ?? []).map((e) => e.id),
      events.map((e) => e.id),
    );
    const gallery = placed(current.gallery)
      .flatMap((p) => {
        const position = move(p.position + 1) - 1;
        return position < 0 ? [] : [{ ...p, position }];
      })
      .sort((a, b) => a.position - b.position);
    return { ...current, events, gallery };
  }
  function moveEvent(index: number, delta: number) {
    setDraft((current) => {
      const events = [...(current.events ?? [])];
      const to = index + delta;
      if (!events[index] || !events[to]) return current;
      [events[index], events[to]] = [events[to], events[index]];
      return {
        ...withEvents(current, events),
        ...(terrace && {
          terrace: { ...current.terrace, customEventOrder: true },
        }),
        ...(scrapbook &&
          !kalyani && {
            scribbled: { ...current.scribbled, customEventOrder: true },
          }),
      };
    });
    markEdited();
  }

  function removeEvent(id: string) {
    eventHeading.current?.focus();
    setDraft((current) =>
      withEvents(
        current,
        (current.events ?? []).filter((event) => event.id !== id),
      ),
    );
    clearEventFields(id);
    markEdited();
  }

  function clearEventFields(id: string) {
    const removeField = (current: DateFields) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => key !== id));
    setDates(removeField);
    setEndDates(removeField);
    setPins(removeField);
  }

  function addEvent() {
    if ((draft.events?.length ?? 0) >= MAX_EVENTS) return;
    const id = crypto.randomUUID();
    newEvent.current = id;
    setDraft((current) => {
      if ((current.events?.length ?? 0) >= MAX_EVENTS) return current;
      return withEvents(current, [...(current.events ?? []), { id }]);
    });
    markEdited();
  }

  function requiresCity(id: string) {
    const original = initialDraft.data.events?.find((e) => e.id === id)?.venue;
    return !original?.address || !!original.city;
  }
  // Navigation validates visible fields separately from incomplete draft saves.
  function canContinue(destination: string, parsed = snapshot()) {
    const final = destination === "review" || destination === "preview";
    const names = activeSection === "couple" || final;
    const main = Math.max(0, wedding);
    const problems: Record<string, string> = {};
    function requireText(path: string, value?: string) {
      if (!value?.trim()) problems[path] = "Please fill in this field.";
    }
    if (names) {
      requireText("couple.partnerOne", draft.couple?.partnerOne);
      requireText("couple.partnerTwo", draft.couple?.partnerTwo);
    }
    const items = draft.events?.length ? draft.events : [defaultEvent];
    const leavingDetails = ![
      "couple",
      "celebrations",
      "venue",
      "content",
    ].includes(destination);
    items.forEach((item, index) => {
      const primary = index === main;
      const quickFields =
        primary &&
        (activeSection === "couple" || (!draft.events?.length && final));
      const checkDate =
        quickFields || leavingDetails || activeSection === "celebrations";
      const checkVenue =
        quickFields ||
        leavingDetails ||
        (activeSection === "venue" && destination !== "celebrations");
      const path = "events." + index;
      const value =
        dates[item.id] ??
        (item.startsAt ? localEventTime(item.startsAt, displayZone) : "");
      if (checkDate) {
        requireText(path + ".title", item.title);
        if (quickFields) {
          const [date, time] = value.split("T");
          requireText(path + ".date", date);
          requireText(path + ".time", time);
        } else if (!value.split("T")[0] || !value.split("T")[1])
          problems[path + ".startsAt"] = value
            ? "Enter the date and time."
            : "Please fill in this field.";
      }
      if (checkVenue && (primary || !item.venue?.pending)) {
        if (primary && !baptism && requiresCity(item.id))
          requireText(path + ".venue.city", item.venue?.city);
        requireText(path + ".venue.name", item.venue?.name);
        requireText(path + ".venue.address", item.venue?.address);
      }
    });
    for (const issue of parsed.issues ?? []) {
      if (
        issue.path.endsWith(".startsAt") &&
        (problems[issue.path.replace(".startsAt", ".date")] ||
          problems[issue.path.replace(".startsAt", ".time")])
      )
        continue;
      problems[issue.path] ??= issue.message;
    }
    if (final || destination === "rsvp" || destination === "music") {
      const firstMissing = missingPhotos()[0];
      if (firstMissing)
        problems[firstMissing] ??= "Please add this photo to continue.";
    }
    setNavigationErrors(problems);
    const first = Object.keys(problems)[0];
    if (!first) return true;
    focusInvalid.current = true;
    const quickPath =
      first.startsWith("events." + main + ".") &&
      (activeSection === "couple" || !draft.events?.length) &&
      /\.(date|time|startsAt|venue\.(name|address|city|mapsUrl))$/.test(first);
    if (quickPath) setSection("couple");
    else revealIssue([{ path: first, message: problems[first] }]);
    return false;
  }
  useEffect(() => {
    if (!focusInvalid.current) return;
    focusInvalid.current = false;
    const field = Array.from(
      formRef.current?.querySelectorAll<HTMLElement>('[aria-invalid="true"]') ??
        [],
    ).find((el) => el.getClientRects().length);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center", behavior: "instant" });
    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement
    ) {
      // The draft may be saved incomplete. Show the browser prompt only on navigation.
      if (field.required && !field.value.trim() && !field.validity.badInput) {
        field.setCustomValidity("Please fill in this field.");
        field.addEventListener("input", () => field.setCustomValidity(""), {
          once: true,
        });
      }
      field.reportValidity();
    }
  }, [navigationErrors]);

  function snapshot(): ReturnType<typeof readEditorSnapshot> {
    const invalidDates = Array.from(
      formRef.current?.querySelectorAll<HTMLInputElement>(
        'input[type="datetime-local"],input[id^="studio-events-"][type="date"],input[id^="studio-events-"][type="time"]',
      ) ?? [],
    ).flatMap((input) =>
      input.validity.badInput
        ? [
            {
              path: input.id.replace(
                /^studio-events-(\d+)-(startsAt|endsAt|date|time)$/,
                "events.$1.$2",
              ),
              message:
                "Complete the ceremony date and time or clear the field.",
            },
          ]
        : [],
    );
    if (invalidDates.length) return { issues: invalidDates };

    // A host name can already contain a newline in a saved API draft.
    const entries =
      hosts === savedHostsText
        ? saved.data.hosts
        : hosts
            .split("\n")
            .map((host) => host.trim())
            .filter(Boolean);
    const result = readEditorSnapshot(
      {
        ...draft,
        timeZone: displayZone,
        hosts:
          hosts === savedHostsText || entries?.length ? entries : undefined,
      },
      dates,
      endDates,
      pins,
    );
    const issue =
      result.snapshot &&
      weddingIssue(
        saved.templateKey,
        result.snapshot,
        bounds.start,
        saved.data,
      );
    return issue ? { issues: [issue] } : result;
  }

  function accept(current: Draft, message: string) {
    retrying.current = false;
    setLastAutoSave(undefined);
    setPaused(false);
    setSaved(current);
    setDraft({ ...current.data, timeZone: "Asia/Kolkata" });
    setNavigationErrors({});
    setDates({});
    setEndDates({});
    setPins({});
    setHosts(current.data.hosts?.join("\n") ?? "");
    setProblem(undefined);
    setConfirmReload(false);
    setNotice(message);
  }

  function revealIssue(issues?: FieldIssue[]) {
    const path = issues?.[0]?.path.replace(/^data\./, "");
    if (!path) return;
    if (
      !baptism &&
      path.startsWith("events." + Math.max(0, wedding) + ".") &&
      !/\.(endsAt|location|dressCode|motif|coordinates|arrivalNote)$/.test(path)
    )
      setSection("couple");
    else if (path.startsWith("events."))
      setSection(
        /\.venue\b|\.location\b/.test(path) ? "venue" : "celebrations",
      );
    else if (path.startsWith("issueVenue") || path === "showVenueImage")
      setSection("photos");
    else if (
      path === "babyName" ||
      path === "baptismChild" ||
      path.startsWith("couple.")
    )
      setSection("couple");
    else if (
      path.startsWith("coverImage") ||
      path.startsWith("gallery.") ||
      path.includes(".photos.")
    )
      setSection("photos");
    else setSection("content");
  }

  function galleryPhoto(index: number) {
    const slot = galleryPlan[index];
    if (!mediaAvailable || !slot) return null;
    const savedIndex = gallery.findIndex((p) => p.position === index);
    const issues = { ...fieldErrors };
    for (const name of ["src", "alt", "caption"]) {
      const path = "gallery." + index + "." + name,
        issue = fieldErrors["gallery." + savedIndex + "." + name];
      if (issue) issues[path] = issue;
      else delete issues[path];
    }
    return (
      <StudioPhoto
        draftId={saved.id}
        required={requiredGallery(slot)}
        field={"gallery." + index}
        label={slot.label}
        photo={gallery[savedIndex]}
        available={mediaAvailable}
        disabled={editingBlocked || mediaBusy}
        issues={issues}
        onBusy={trackPhotoUpload}
        onTarget={targetPhoto}
        onChange={(image) => {
          setDraft((current) => ({
            ...current,
            gallery: setPhoto(current.gallery, index, image),
          }));
          markEdited();
        }}
      />
    );
  }
  async function save(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const automatic = !event;
    if (
      running.current ||
      mediaBusy ||
      confirmReload ||
      problem?.status === 409 ||
      problem?.status === 404
    )
      return;
    backgroundError.current = automatic;
    const parsed = snapshot();
    if (published && missingPhotos().length) {
      canContinue("preview", parsed);
      return;
    }
    if (!parsed.snapshot) {
      if (automatic) {
        setPaused(true);
        return;
      }
      revealIssue(parsed.issues);
      setProblem({
        message: "Check the highlighted details and try again.",
        issues: parsed.issues,
      });
      return;
    }
    running.current = true;
    setBusy(automatic ? "auto" : "save");
    setProblem(undefined);
    setNotice("");
    const result = await saveStudioDraft(
      saved.id,
      {
        data: parsed.snapshot,
        schemaVersion: saved.schemaVersion,
        expectedVersion: saved.version,
      },
      published,
    );
    if (
      automatic &&
      !published &&
      !retrying.current &&
      "status" in result &&
      result.status === 409
    ) {
      const latest = await getStudioDraft(saved.id);
      if (
        "draft" in latest &&
        latest.draft.id === saved.id &&
        latest.draft.templateId === saved.templateId &&
        latest.draft.templateKey === saved.templateKey &&
        latest.draft.version > saved.version
      ) {
        const remote = latest.draft;
        const merged = reconcileDraft(saved.data, parsed.snapshot, remote.data);
        if (
          merged &&
          JSON.stringify(merged) === JSON.stringify(parsed.snapshot)
        ) {
          // An acknowledged write can race its response. Preserve typing and
          // pending uploads while advancing the version for the next save.
          const acknowledged =
            JSON.stringify(merged) === JSON.stringify(remote.data);
          setSaved(remote);
          setLastAutoSave(acknowledged ? fields : undefined);
          retrying.current = !acknowledged;
          running.current = false;
          setBusy(undefined);
          return;
        }
        if (merged && latestFields.current === fields) {
          // Rebase the editor once. The normal debounce saves against the fresh version,
          // and another conflict stops here instead of overwriting concurrent changes.
          accept(remote, "");
          setDraft({ ...merged, timeZone: "Asia/Kolkata" });
          setHosts(merged.hosts?.join("\n") ?? "");
          retrying.current =
            JSON.stringify(merged) !== JSON.stringify(remote.data);
          running.current = false;
          setBusy(undefined);
          return;
        }
      }
    }
    if (
      "draft" in result &&
      result.draft.id === saved.id &&
      result.draft.templateKey === saved.templateKey &&
      result.draft.version > saved.version
    ) {
      if (automatic) {
        // Advance the server version without replacing newer input or moving the caret.
        retrying.current = false;
        setSaved(result.draft);
        setLastAutoSave(fields);
      } else
        accept(
          result.draft,
          published ? "Invitation updated." : "Draft saved.",
        );
    } else
      setProblem(
        "status" in result
          ? requestProblem(result.status, result.issues)
          : requestProblem(0),
      );
    running.current = false;
    setBusy(undefined);
  }

  const autoSave = useEffectEvent(() => {
    void save();
  });
  useEffect(() => {
    if (
      published ||
      !dirty ||
      busy ||
      problem ||
      mediaBusy ||
      confirmReload ||
      paused
    )
      return;
    const timer = window.setTimeout(() => autoSave(), 700);
    return () => window.clearTimeout(timer);
  }, [
    published,
    dirty,
    fields,
    busy,
    problem,
    mediaBusy,
    confirmReload,
    paused,
  ]);
  async function reload() {
    if (running.current || mediaBusy) return;
    running.current = true;
    setBusy("reload");
    const result = await getStudioDraft(saved.id, published);
    if (
      "draft" in result &&
      result.draft.id === saved.id &&
      result.draft.templateKey === saved.templateKey &&
      result.draft.version > saved.version
    ) {
      accept(result.draft, "Latest saved draft loaded.");
    } else {
      const status = "status" in result ? result.status : 0;
      const message =
        status === 401
          ? "Sign in again to load the latest saved copy. Your edits are still here."
          : status === 404
            ? "This draft is unavailable. Your edits are still visible."
            : "We couldn’t load the latest saved copy. Your edits are still here. Try loading it again.";
      setProblem({ message, status: 409, signIn: status === 401 });
    }
    running.current = false;
    setBusy(undefined);
  }

  function showPreview(
    event: React.MouseEvent<HTMLButtonElement>,
    section?: string,
  ) {
    const parsed = snapshot();
    if (!canContinue("preview", parsed) || !parsed.snapshot) return;
    previewButtonId.current = event.currentTarget.id;
    backgroundError.current = false;
    const next = prepareStudioPreview(parsed.snapshot);
    if (next.invitation) {
      lastScroll.current = window.scrollY;
      setPreview({
        invitation: next.invitation,
        skipped: next.skipped,
        section,
      });
    } else if (!inlinePreview && !problem) {
      setProblem({ message: next.guidance });
    } else setNotice(next.guidance);
  }

  const { phone, frames } = useMemo(() => {
    if (!inlinePreview || preview) return {};
    const current = readEditorSnapshot(draft, dates, endDates, pins).snapshot;
    const phone = phoneInvitation({
      ...(current ?? saved.data),
      // Incomplete dates must not freeze the live crop at its last saved value.
      coverImage: draft.coverImage,
      gallery: draft.gallery,
      scribbled: draft.scribbled,
      entreNous: draft.entreNous,
      issueVenue: draft.issueVenue,
      showVenueImage: draft.showVenueImage,
      couple: draft.couple,
      hosts: hosts
        .split("\n")
        .map((h) => h.trim())
        .filter(Boolean),
    });
    return {
      phone,
      frames:
        phone && mediaAvailable
          ? previewFrames(key, phone, saved.id, photoTarget)
          : undefined,
    };
  }, [
    inlinePreview,
    photoTarget,
    preview,
    draft,
    dates,
    endDates,
    pins,
    saved.data,
    hosts,
    key,
    saved.id,
    mediaAvailable,
  ]);

  if (preview) {
    const content = (
      <>
        <DemoWatermark mode="personalized" />
        <InvitationRenderer
          embedded={preview.section ? true : undefined}
          existingInvitation
          templateId={saved.templateKey}
          invitation={preview.invitation}
          musicPosition={mazha ? mazhaMusicPosition : undefined}
          privateDraftId={saved.id}
          localSoundtrack={localSoundtrack}
        />
      </>
    );
    return (
      <DevicePreview
        name={templateName}
        personalized={{
          backLabel: "Back to editor",
          back: () => {
            restoreFocus.current = true;
            setPreview(undefined);
          },
          saving:
            !published &&
            !problem &&
            !paused &&
            (dirty || Boolean(busy) || mediaBusy),
          checkoutHref:
            !published && !dirty && !busy && !mediaBusy
              ? (checkoutUrl ?? "/checkout/" + saved.id)
              : undefined,
          purchase: published
            ? undefined
            : async () =>
                "Return to the editor and save your changes before purchasing.",
          hint: preview.skipped
            ? "Incomplete ceremonies are hidden until their details are filled in."
            : undefined,
          content: preview.section ? (
            <PhoneSectionProvider value={preview.section}>
              <div
                ref={(node) => {
                  if (node && preview.section)
                    return followSection(node, key, preview.section);
                }}
              >
                <div className="guest-device-content">{content}</div>
              </div>
            </PhoneSectionProvider>
          ) : (
            content
          ),
        }}
      />
    );
  }
  const editingBlocked = busy === "reload" || busy === "save";
  const primary = Math.max(0, wedding);
  const quick = activeSection === "couple";
  const celebrationLimit = temple ? MAX_TEMPLE_EVENT_FLOWS : MAX_EVENTS;
  const defaultEvent: DraftEvent = {
    id: "wedding",
    title: baptism ? "Holy Baptism" : "Wedding",
  };
  const events = draft.events?.length
    ? draft.events
    : quick
      ? [defaultEvent]
      : [];
  const mainEvent = events[primary];
  const when = mainEvent
    ? (dates[mainEvent.id] ??
      (mainEvent.startsAt
        ? localEventTime(mainEvent.startsAt, displayZone)
        : ""))
    : "";
  const detailsTitle = baptism
    ? "Your baptism details"
    : "Your wedding details";
  const headings: Record<string, string> = {
    couple: detailsTitle,
    photos: "Your photos",
    review: "Review your invitation",
  };
  const introduction: Record<string, string> = {
    couple:
      "Start with the essentials. We’ll take care of the wording and layout.",
    photos: `Choose a photo for each frame. Crop it to fit the invitation. JPEG, PNG or WebP up to ${MAX_ORIGINAL_PHOTO_MB} MB and ${MAX_ORIGINAL_PHOTO_MEGAPIXELS} MP per photo.`,
    review: "Select a section to preview it, or edit just that part.",
  };
  const weddingFlow = quick && !baptism;
  const celebrationRows = (
    <>
      <div className="added-celebrations">
        {events.map((item, index) =>
          item.templePageId ? null : index === primary ? (
            events.length > 1 && !baptism ? (
              <div key={item.id}>
                <span>{item.title || "Wedding"}</span>
              </div>
            ) : null
          ) : (
            <div key={item.id}>
              <button
                type="button"
                disabled={editingBlocked || mediaBusy}
                onClick={() =>
                  setCelebration({
                    event:
                      readEditorSnapshot(draft, dates, endDates, pins).snapshot
                        ?.events?.[index] ?? item,
                  })
                }
              >
                <V4Icon name="edit" size={15} />
                {item.title || "Edit celebration"}
              </button>
              {[-1, 1].map((delta) => {
                let to = index + delta;
                while (events[to] && events[to].templePageId) to += delta;
                if (!events[to]) return null;
                const swapped = [...events];
                [swapped[index], swapped[to]] = [swapped[to], swapped[index]];
                // A template may infer the wedding from event order. Do not shift its date or edit deadline.
                const picked = weddingIndex(key, { ...draft, events: swapped });
                if (swapped[picked]?.id !== mainEvent.id) {
                  if (
                    to !== primary ||
                    !events[to + delta] ||
                    events[to + delta].templePageId
                  )
                    return null;
                  to += delta;
                  const alternative = [...events];
                  [alternative[index], alternative[to]] = [
                    alternative[to],
                    alternative[index],
                  ];
                  if (
                    weddingIndex(key, { ...draft, events: alternative }) !==
                    primary
                  )
                    return null;
                }
                return (
                  <button
                    key={delta}
                    type="button"
                    aria-label={
                      "Move " + item.title + (delta < 0 ? " up" : " down")
                    }
                    onClick={() => moveEvent(index, to - index)}
                    disabled={editingBlocked || mediaBusy}
                  >
                    {delta < 0 ? "↑" : "↓"}
                  </button>
                );
              })}
              <button
                type="button"
                aria-label={"Remove " + (item.title || "celebration")}
                onClick={() => removeEvent(item.id)}
                disabled={editingBlocked || mediaBusy}
              >
                ×
              </button>
            </div>
          ),
        )}
      </div>
      {events.length < celebrationLimit ? (
        <button
          type="button"
          disabled={editingBlocked || mediaBusy}
          onClick={() => {
            setCelebration({});
          }}
        >
          + Add celebration
        </button>
      ) : null}
    </>
  );
  const editor = (
    <StudioShell
      editor
      account={account}
      title={templateName}
      back={
        <>
          <Link
            className="studio-link personal-templates"
            href="/templates"
            onNavigate={(e) => {
              if (
                (dirty || mediaBusy) &&
                !window.confirm("Leave Studio and discard your unsaved edits?")
              )
                e.preventDefault();
            }}
          >
            <V4Icon name="layers" size={16} /> Templates
          </Link>
          <Link
            href="/studio"
            prefetch={false}
            className="studio-link"
            onNavigate={(event) => {
              if (
                (dirty || mediaBusy) &&
                !window.confirm("Leave Studio and discard your unsaved edits?")
              )
                event.preventDefault();
            }}
          >
            Studio
          </Link>
          <div className="personal-toolbar">
            <div>
              <span className="ux-status-badge">
                {published ? "Published" : "Private draft"}
              </span>
              <span role="status">
                {mediaBusy && !musicUploading
                  ? "Uploading photos…"
                  : musicUploading
                    ? "Uploading music…"
                    : busy === "auto"
                      ? "Saving…"
                      : busy === "save"
                        ? published
                          ? "Saving changes…"
                          : "Saving draft…"
                        : busy === "reload"
                          ? "Loading latest draft…"
                          : published && problem
                            ? "Check your changes before saving."
                            : problem
                              ? dirty
                                ? "Unsaved changes. Draft needs attention."
                                : "Draft needs attention"
                              : dirty
                                ? paused
                                  ? "Complete the highlighted details to save."
                                  : published
                                    ? "Unsaved changes. Save to update your guest link."
                                    : "Saving…"
                                : notice || "All changes saved"}
              </span>
            </div>
            <div className="personal-actions">
              {published && !busy && !mediaBusy && !dirty && (
                <a className="studio-link" href={"/publish/" + saved.id}>
                  Manage and share
                </a>
              )}{" "}
              <Button
                title="Preview invitation"
                variant="secondary"
                disabled={Boolean(busy) || mediaBusy}
                id="studio-preview-toolbar"
                onClick={showPreview}
              >
                <V4Icon name="expand" size={17} />
                <span className="sr-only">Preview invitation</span>
              </Button>
              {published && (
                <Button
                  type="submit"
                  form="studio-edit-form"
                  disabled={
                    Boolean(busy) ||
                    mediaBusy ||
                    confirmReload ||
                    problem?.status === 409 ||
                    problem?.status === 404
                  }
                >
                  Save changes
                </Button>
              )}
            </div>
          </div>
        </>
      }
    >
      <div
        className="studio-workspace ux-studio-workspace personal-workspace"
        data-section={activeSection}
        data-mobile-editor="true"
      >
        <div className="studio-edit-pane ux-studio-edit">
          <PersonaliseSteps
            sections={sections}
            current={activeSection}
            choose={choose}
          />
          <div className="personal-panel">
            {!headings[activeSection] && (
              <p className="studio-location">
                Section{" "}
                {sections.findIndex((item) => item.id === activeSection) + 1} of{" "}
                {sections.length}
              </p>
            )}
            <h2 tabIndex={-1} ref={panelHeading} className="ux-editor-heading">
              {headings[activeSection] ??
                sections.find((item) => item.id === activeSection)?.label}
            </h2>
            {introduction[activeSection] && (
              <p className="personal-intro">{introduction[activeSection]}</p>
            )}
            {activeSection === "review" && (
              <>
                <InvitationReview
                  mainIndex={primary}
                  sections={sections}
                  draft={draft}
                  when={when}
                  choose={(id) =>
                    choose(
                      !baptism && (id === "venue" || id === "celebrations")
                        ? "couple"
                        : id,
                    )
                  }
                  baptism={baptism}
                  selected={reviewSection}
                  inspect={(id, event) => {
                    // Small screens have no inline phone to navigate. Use the existing preview instead.
                    if (!inlinePreview) {
                      if (!busy && !mediaBusy) showPreview(event, id);
                      return;
                    }
                    setReviewSection(id);
                    navigate((n) => n + 1);
                  }}
                />
                {!baptism && (
                  <SharingPreview
                    draft={draft}
                    draftId={saved.id}
                    onChange={(sharingPhoto) => update({ sharingPhoto })}
                  />
                )}
              </>
            )}
            <form
              id="studio-edit-form"
              ref={formRef}
              aria-label="Invitation editor"
              className="studio-form"
              onFocusCapture={(event) => {
                if (event.target.closest("[data-photo-field]")) return;
                setPhotoTarget(undefined);
                if (event.target.matches("input,textarea,select"))
                  navigate((n) => n + 1);
              }}
              onChangeCapture={(event) => {
                const id = event.target.id;
                if (!id || !Object.keys(navigationErrors).length) return;
                const path = id.replace(/^studio-/, "").replaceAll("-", ".");
                setNavigationErrors((errors) =>
                  Object.fromEntries(
                    Object.entries(errors).filter(
                      ([key]) =>
                        key !== path &&
                        !(
                          key.endsWith(".startsAt") &&
                          path.replace(/\.(date|time)$/, ".startsAt") === key
                        ),
                    ),
                  ),
                );
              }}
              onSubmit={save}
              noValidate
            >
              {dirty && notice && <p role="status">{notice}</p>}
              {problem && (
                <div
                  className="studio-panel studio-error"
                  ref={errorRef}
                  role="alert"
                  tabIndex={-1}
                >
                  <p>{problem.message}</p>
                  {!published &&
                    ![401, 404, 409].includes(problem.status ?? 0) && (
                      <Button
                        type="submit"
                        variant="secondary"
                        disabled={Boolean(busy) || mediaBusy}
                      >
                        Retry save
                      </Button>
                    )}
                  {problem.issues?.length ? (
                    <ul className="list-disc pl-5">
                      {problem.issues.map(({ path, message }, index) => (
                        <li key={`${path}-${index}`}>{message}</li>
                      ))}
                    </ul>
                  ) : null}
                  {(problem.status === 401 || problem.signIn) && (
                    <a
                      href={signIn}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="studio-link"
                    >
                      Sign in again in a new tab
                    </a>
                  )}
                  {problem.status === 409 &&
                    (!confirmReload ? (
                      <div>
                        <Button
                          variant="secondary"
                          onClick={() => setConfirmReload(true)}
                        >
                          Load latest saved copy
                        </Button>
                      </div>
                    ) : (
                      <div className="grid gap-2">
                        <p>
                          Loading the latest copy will discard these unsaved
                          edits.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            disabled={Boolean(busy) || mediaBusy}
                            onClick={reload}
                          >
                            Discard edits and reload
                          </Button>
                          <Button
                            variant="ghost"
                            disabled={Boolean(busy)}
                            onClick={() => setConfirmReload(false)}
                          >
                            Keep editing
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
              <fieldset
                id="studio-details"
                disabled={editingBlocked}
                className="studio-events"
              >
                <legend className="sr-only">Invitation details</legend>
                {baptism && (
                  <div data-editor-panel="couple">
                    <StudioField
                      path="babyName"
                      label="Baby name"
                      value={draft.babyName}
                      onChange={(babyName) => update({ babyName })}
                      issues={fieldErrors}
                    />
                    <label>
                      Join us for the Baptism of our{" "}
                      <select
                        value={draft.baptismChild ?? "daughter"}
                        onChange={(e) =>
                          update({
                            baptismChild:
                              e.target.value === "son" ? "son" : "daughter",
                          })
                        }
                      >
                        <option>daughter</option>
                        <option>son</option>
                      </select>
                    </label>
                  </div>
                )}
                {!weddingFlow && (
                  <div data-editor-panel="couple">
                    <StudioField
                      path="couple.partnerOne"
                      label={baptism ? "Parent 1 name" : "Partner 1 name"}
                      value={draft.couple?.partnerOne}
                      onChange={(partnerOne) =>
                        update({ couple: { ...draft.couple, partnerOne } })
                      }
                      issues={fieldErrors}
                    />
                    <StudioField
                      path="couple.partnerTwo"
                      label={baptism ? "Parent 2 name" : "Partner 2 name"}
                      value={draft.couple?.partnerTwo}
                      onChange={(partnerTwo) =>
                        update({ couple: { ...draft.couple, partnerTwo } })
                      }
                      issues={fieldErrors}
                    />
                  </div>
                )}
                <div data-editor-panel="content">
                  {baptism && (
                    <details>
                      <summary>Customize invitation wording</summary>
                      <div className="studio-grid">
                        {baptismCopyFields.map(([key, label, hint]) => (
                          <StudioField
                            key={key}
                            path={"baptismCopy." + key}
                            label={label}
                            hint={hint}
                            value={draft.baptismCopy?.[key]}
                            onChange={(value) =>
                              update({
                                baptismCopy: {
                                  ...draft.baptismCopy,
                                  [key]: value,
                                },
                              })
                            }
                            issues={fieldErrors}
                          />
                        ))}
                      </div>
                    </details>
                  )}
                  {!entreNous && !velvet && (
                    <StudioField
                      path="welcomeNote"
                      label={
                        terrace
                          ? "With Love & Best Wishes · Couple’s message"
                          : mazha
                            ? "Formal invitation copy"
                            : baptism
                              ? "Message from parents"
                              : gazette
                                ? "Love story (headline, story and quote on separate lines)"
                                : hours || sky
                                  ? "Invitation letter (optional)"
                                  : sheet
                                    ? issue
                                      ? "Invitation letter (optional)"
                                      : "Our story (optional)"
                                    : "Welcome message"
                      }
                      multiline
                      value={draft.welcomeNote}
                      onChange={(welcomeNote) => update({ welcomeNote })}
                      issues={fieldErrors}
                    />
                  )}
                  {noor && (
                    <NoorFields
                      draft={draft}
                      issues={fieldErrors}
                      onChange={(noor) => update({ noor })}
                    />
                  )}
                  {mazha && (
                    <>
                      {draft.mazha?.edition === "backwaters" && (
                        <label>
                          <input
                            type="checkbox"
                            checked={draft.mazha.countdown !== false}
                            onChange={(e) =>
                              update({
                                mazha: {
                                  ...draft.mazha,
                                  countdown: e.target.checked,
                                },
                              })
                            }
                          />{" "}
                          Show wedding countdown
                        </label>
                      )}
                      <StudioField
                        path="mazha.heading"
                        label="Invitation heading"
                        value={draft.mazha?.heading}
                        issues={fieldErrors}
                        onChange={(heading) =>
                          update({ mazha: { ...draft.mazha, heading } })
                        }
                      />
                      <StudioField
                        path="mazha.blessing"
                        label="Family blessing"
                        value={draft.mazha?.blessing}
                        issues={fieldErrors}
                        multiline
                        onChange={(blessing) =>
                          update({ mazha: { ...draft.mazha, blessing } })
                        }
                      />
                      <label className="studio-field">
                        Main wedding event
                        <select
                          value={draft.mazha?.mainEventId ?? ""}
                          onChange={({ currentTarget }) =>
                            update({
                              mazha: {
                                ...draft.mazha,
                                mainEventId: currentTarget.value || undefined,
                              },
                            })
                          }
                        >
                          <option value="">
                            Choose from the wedding schedule automatically
                          </option>
                          {(draft.events ?? []).map((event, index) => (
                            <option key={event.id} value={event.id}>
                              {event.title || `Event ${index + 1}`}
                            </option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  {temple && (
                    <TempleFields
                      draft={draft}
                      issues={fieldErrors}
                      onChange={(temple) => update({ temple })}
                    />
                  )}
                  {entreNous && (
                    <>
                      {(
                        [
                          ["story", "Our story"],
                          ["partnerOneBio", "First partner introduction"],
                          ["partnerTwoBio", "Second partner introduction"],
                        ] as const
                      ).map(([field, label]) => (
                        <StudioField
                          key={field}
                          path={"entreNous." + field}
                          label={label}
                          multiline
                          value={draft.entreNous?.[field]}
                          onChange={(value) =>
                            update({
                              entreNous: { ...draft.entreNous, [field]: value },
                            })
                          }
                          issues={fieldErrors}
                        />
                      ))}
                    </>
                  )}
                  {terrace && (
                    <TerraceFields
                      details={draft.terrace}
                      onChange={(details) => update({ terrace: details })}
                    />
                  )}
                  {scrapbook && (
                    <ScribbledFields
                      kalyani={kalyani}
                      details={draft.scribbled}
                      issues={fieldErrors}
                      change={(patch) =>
                        update({ scribbled: { ...draft.scribbled, ...patch } })
                      }
                    />
                  )}
                </div>
                {soundtrack && (
                  <div data-editor-panel="music">
                    <StudioMusic
                      draftId={saved.id}
                      music={draft.music}
                      available={mediaAvailable}
                      disabled={editingBlocked || mediaBusy}
                      trackUpload={setMusicUploading}
                      change={(music) => update({ music })}
                    />
                  </div>
                )}
                <div data-editor-panel="rsvp">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.rsvp?.enabled ?? false}
                      onChange={(event) =>
                        update({
                          rsvp: { enabled: event.currentTarget.checked },
                        })
                      }
                    />
                    Accept RSVP responses on the published invitation
                  </label>
                  <p className="text-sm">
                    In Studio, open RSVP responses from All or Published to see
                    your private guest list, messages and headcount. Only you
                    can see the replies.
                  </p>
                </div>
                <div data-editor-panel="content">
                  <StudioField
                    path="closingNote"
                    label={
                      entreNous
                        ? "RSVP message"
                        : terrace
                          ? "Family wishes and acknowledgements"
                          : mazha
                            ? "Farewell message"
                            : "Closing message"
                    }
                    hint={
                      mazha
                        ? "Appears by the jasmine canoe at the end of the invitation."
                        : undefined
                    }
                    multiline
                    value={draft.closingNote}
                    onChange={(closingNote) => update({ closingNote })}
                    issues={fieldErrors}
                  />
                  {!baptism && (
                    <StudioField
                      path="hosts"
                      label={mazha ? "Parents and hosts" : "Hosts"}
                      multiline
                      value={hosts}
                      onChange={(value) => {
                        setHosts(value);
                        markEdited();
                      }}
                      hint="Enter one host name per line."
                      issues={{
                        ...fieldErrors,
                        hosts:
                          fieldErrors.hosts ??
                          Object.entries(fieldErrors).find(([key]) =>
                            key.startsWith("hosts."),
                          )?.[1] ??
                          "",
                      }}
                    />
                  )}
                </div>
              </fieldset>
              {mediaAvailable && (
                <div id="studio-photos" className="studio-photo-list">
                  <div data-editor-panel={coverPanel}>
                    {!entreNous && !velvet && (
                      <StudioPhoto
                        draftId={saved.id}
                        label={
                          baptism
                            ? "Baby portrait"
                            : kalyani
                              ? "Couple locket"
                              : temple
                                ? "Album portrait"
                                : road
                                  ? "Couple portrait"
                                  : mazha &&
                                      draft.mazha?.edition === "backwaters"
                                    ? "First frame"
                                    : sky
                                      ? "Letter portrait"
                                      : mazha || noor
                                        ? "Venue photo"
                                        : album
                                          ? plan[0].label
                                          : undefined
                        }
                        required={requiredCover}
                        photo={draft.coverImage}
                        available={mediaAvailable}
                        disabled={editingBlocked}
                        issues={fieldErrors}
                        onChange={(coverImage) =>
                          update({
                            coverImage,
                            ...(scrapbook &&
                            coverImage &&
                            coverImage.src !== draft.coverImage?.src
                              ? {
                                  scribbled: {
                                    ...draft.scribbled,
                                    heroMode: "photo" as const,
                                  },
                                }
                              : {}),
                          })
                        }
                        onBusy={trackPhotoUpload}
                        onTarget={targetPhoto}
                      />
                    )}
                  </div>
                  {issue && (
                    <section
                      aria-label="Venue image"
                      className="grid gap-3 py-4"
                    >
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={draft.showVenueImage !== false}
                          disabled={Boolean(busy) || mediaBusy}
                          onChange={(e) =>
                            update({ showVenueImage: e.target.checked })
                          }
                        />
                        Show venue image
                      </label>
                      <p className="text-sm">
                        {draft.showVenueImage === false
                          ? "Guests will see the venue details and directions only. Turn this on to add a photo."
                          : draft.showVenueImage === undefined &&
                              !draft.issueVenue
                            ? "Choose a landscape photograph for the venue."
                            : "Choose a landscape photograph. The address and directions stay visible without a photo."}
                      </p>
                      {(draft.showVenueImage !== false || draft.issueVenue) && (
                        <StudioPhoto
                          draftId={saved.id}
                          field="issueVenue"
                          label="Venue photo"
                          photo={draft.issueVenue}
                          available={mediaAvailable}
                          disabled={editingBlocked || mediaBusy}
                          issues={fieldErrors}
                          onBusy={trackPhotoUpload}
                          onTarget={targetPhoto}
                          onChange={(photo) =>
                            update({
                              issueVenue: photo,
                              showVenueImage: photo
                                ? draft.showVenueImage !== false
                                : false,
                            })
                          }
                        />
                      )}
                    </section>
                  )}
                  {galleryPlan.map(
                    (slot, i) =>
                      (slot.event === undefined ||
                        slot.event < (draft.events?.length ?? 0)) &&
                      (!slot.dressCode ||
                        draft.events?.some((e) => e.dressCode?.trim()) ||
                        gallery.some((image) => image.position === i)) && (
                        <div key={i} data-editor-panel={slot.panel}>
                          {galleryPhoto(i)}
                        </div>
                      ),
                  )}
                  {entreNous &&
                    entreNousPhotoSlots.map((slot) => (
                      <div key={slot} data-editor-panel={namedPanel(key, slot)}>
                        <StudioPhoto
                          key={slot}
                          required={requirePhotos}
                          field={"entreNous.photos." + slot}
                          label={entreNousPhotoLabels[slot]}
                          draftId={saved.id}
                          photo={draft.entreNous?.photos?.[slot]}
                          available={mediaAvailable}
                          disabled={editingBlocked}
                          issues={fieldErrors}
                          onBusy={trackPhotoUpload}
                          onTarget={targetPhoto}
                          onChange={(photo) => {
                            setDraft((current) => {
                              const photos = { ...current.entreNous?.photos };
                              if (photo) photos[slot] = photo;
                              else delete photos[slot];
                              return {
                                ...current,
                                entreNous: { ...current.entreNous, photos },
                              };
                            });
                            markEdited();
                          }}
                        />
                      </div>
                    ))}
                  {photoSlots.map((slot, index) => (
                    <div key={slot} data-editor-panel={namedPanel(key, slot)}>
                      <StudioPhoto
                        key={slot}
                        required={requirePhotos}
                        field={"scribbled.photos." + slot}
                        label={
                          slot === "childhoodOne"
                            ? "First childhood photo"
                            : slot === "childhoodTwo"
                              ? "Second childhood photo"
                              : velvet
                                ? "Photo booth photo " + (index + 1)
                                : terrace && slot !== "storyDetail"
                                  ? TERRACE_PHOTO_LABELS[slot]
                                  : index < 2
                                    ? "Story photo " + (index + 1)
                                    : "Gallery photo " + (index - 1)
                        }
                        draftId={saved.id}
                        photo={draft.scribbled?.photos?.[slot]}
                        available={mediaAvailable}
                        disabled={editingBlocked}
                        issues={fieldErrors}
                        onBusy={trackPhotoUpload}
                        onTarget={targetPhoto}
                        onChange={(photo) => {
                          setDraft((current) => ({
                            ...current,
                            scribbled: {
                              ...current.scribbled,
                              photos: {
                                ...current.scribbled?.photos,
                                [slot]: photo,
                              },
                            },
                          }));
                          markEdited();
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
              <section
                className="studio-events"
                data-editor-panel="events"
                data-quick={quick}
                aria-labelledby="studio-ceremonies"
              >
                <h2
                  id="studio-ceremonies"
                  className="font-editorial text-2xl"
                  ref={eventHeading}
                  tabIndex={-1}
                >
                  {baptism
                    ? "Baptism ceremony"
                    : terrace || entreNous
                      ? "Wedding events"
                      : "Wedding ceremonies"}
                </h2>
                {(gazette || hours) && (
                  <label>
                    <input
                      type="checkbox"
                      checked={draft.showCountdown !== false}
                      onChange={(e) =>
                        update({ showCountdown: e.target.checked })
                      }
                    />{" "}
                    Show wedding countdown
                  </label>
                )}

                <p className="text-sm" data-ceremony-only>
                  {baptism
                    ? "The first ceremony sets the countdown. Add the date, time and venue guests should use."
                    : album
                      ? "Add up to five ceremonies. Choose wedding rings as the motif for the event that sets the cover date."
                      : entreNous
                        ? `Add up to ${MAX_EVENTS} events. Each event can have its own map link.`
                        : terrace
                          ? `Add up to ${MAX_EVENTS} events. Each event has its own venue and time in IST. The main ceremony sets the cover date and countdown.`
                          : "Set the wedding date and time on the main ceremony. A date and time you enter is interpreted in IST."}
                </p>
                {temple && !quick ? (
                  <TempleProgrammeEditor
                    draft={draft}
                    change={(change) => {
                      setDraft(change);
                      markEdited();
                    }}
                    dates={dates}
                    updateDate={(id, value) => {
                      setDates((current) => ({ ...current, [id]: value }));
                      markEdited();
                    }}
                    zone={displayZone}
                    issues={fieldErrors}
                    disabled={editingBlocked}
                  />
                ) : (
                  <>
                    {events.map((event, index) => (
                      <StudioEventFields
                        flow={
                          weddingFlow && index === primary
                            ? {
                                couple: draft.couple ?? {},
                                change: (patch) =>
                                  update({
                                    couple: { ...draft.couple, ...patch },
                                  }),
                                celebrations: celebrationRows,
                                cityRequired: requiresCity(event.id),
                              }
                            : undefined
                        }
                        quickZone={
                          quick && index === primary ? displayZone : undefined
                        }
                        key={event.id}
                        arabicTitleEnabled={noor}
                        event={event}
                        index={index}
                        eventLabel={terrace || entreNous ? "Event" : "Ceremony"}
                        issues={fieldErrors}
                        disabled={editingBlocked || mediaBusy}
                        localDate={
                          Object.hasOwn(dates, event.id)
                            ? dates[event.id]
                            : event.startsAt
                              ? localEventTime(event.startsAt, displayZone)
                              : ""
                        }
                        order={
                          album || scrapbook || mazha || noor || entreNous
                            ? {
                                moveUp:
                                  index > 0
                                    ? () => moveEvent(index, -1)
                                    : undefined,
                                moveDown:
                                  index + 1 < (draft.events?.length ?? 0)
                                    ? () => moveEvent(index, 1)
                                    : undefined,
                              }
                            : undefined
                        }
                        details={
                          album || scrapbook || mazha || noor
                            ? {
                                localEnd:
                                  endDates[event.id] ??
                                  (event.endsAt
                                    ? localEventTime(event.endsAt, displayZone)
                                    : ""),
                                updateEnd: (value) => {
                                  setEndDates((current) => ({
                                    ...current,
                                    [event.id]: value,
                                  }));
                                  markEdited();
                                },
                                coordinateInput:
                                  pins[event.id] ??
                                  (event.venue?.coordinates
                                    ? event.venue.coordinates.latitude +
                                      ", " +
                                      event.venue.coordinates.longitude
                                    : ""),
                                updateCoordinates: (value) => {
                                  setPins((current) => ({
                                    ...current,
                                    [event.id]: value,
                                  }));
                                  markEdited();
                                },
                                motifLabels: noor
                                  ? {
                                      mehendi: "Emerald Mehendi",
                                      "wedding-rings": "Ivory blossoms",
                                      reception: "Espresso brass",
                                      celebration: "Neutral",
                                      none: "None",
                                    }
                                  : mazha
                                    ? draft.mazha?.edition === "backwaters"
                                      ? riverMotifLabels
                                      : mazhaMotifLabels
                                    : undefined,
                              }
                            : undefined
                        }
                        update={(patch) => updateEvent(event.id, patch)}
                        remove={
                          (draft.events?.length ?? 0) > 1
                            ? () => removeEvent(event.id)
                            : undefined
                        }
                        updateDate={(value) => {
                          if (!draft.events?.length) updateEvent(event.id, {});
                          setDates((current) => ({
                            ...current,
                            [event.id]: value,
                          }));
                          markEdited();
                        }}
                      />
                    ))}
                    <div data-ceremony-only>
                      <Button
                        variant="secondary"
                        disabled={
                          Boolean(busy) ||
                          (draft.events?.length ?? 0) >= MAX_EVENTS
                        }
                        onClick={addEvent}
                      >
                        {terrace || entreNous ? "Add event" : "Add ceremony"}
                      </Button>
                    </div>
                  </>
                )}
              </section>
            </form>
            {celebration && mainEvent && (
              <AddCelebration
                template={key}
                river={story}
                date={when.split("T")[0]}
                venue={mainEvent.venue}
                initial={celebration.event}
                onClose={() => setCelebration(undefined)}
                onSave={(item) => {
                  if (celebration.event) clearEventFields(item.id);
                  setDraft((current) => {
                    if (!current.events?.length)
                      current = { ...current, events: [defaultEvent] };
                    if (!current.events) return current;
                    if (
                      celebration.event
                        ? !current.events.some((e) => e.id === item.id)
                        : current.events.length >= celebrationLimit
                    )
                      return current;
                    const next = celebration.event
                      ? {
                          ...current,
                          events: current.events.map((e) =>
                            e.id === item.id ? item : e,
                          ),
                        }
                      : withEvents(current, [...current.events, item]);
                    if (temple)
                      return {
                        ...next,
                        temple: {
                          ...current.temple,
                          mainEventId: mainEvent.id,
                        },
                      };
                    if (mazha)
                      return {
                        ...next,
                        mazha: { ...current.mazha, mainEventId: mainEvent.id },
                      };
                    if (noor)
                      return {
                        ...next,
                        noor: { ...current.noor, mainEventId: mainEvent.id },
                      };
                    // Some templates infer the main event from its motif. Keep the wedding day stable when adding a symbolic illustration.
                    if (weddingIndex(key, next) !== primary)
                      return {
                        ...next,
                        events: next.events?.map((e, i) =>
                          i === primary
                            ? { ...e, motif: "wedding-rings" as const }
                            : e,
                        ),
                      };
                    return next;
                  });
                  markEdited();
                  setCelebration(undefined);
                }}
              />
            )}
            {quick && baptism && celebrationRows}
            {activeSection === "couple" ? (
              <div className="personal-next">
                <span />
                <button
                  type="button"
                  onClick={() => choose(mediaAvailable ? "photos" : "rsvp")}
                >
                  Continue to {mediaAvailable ? "photos" : "RSVP"}
                </button>
              </div>
            ) : activeSection === "review" ? (
              <div className="personal-next">
                <button
                  type="button"
                  disabled={Boolean(busy) || mediaBusy}
                  id="studio-preview-full"
                  onClick={showPreview}
                >
                  Full preview
                </button>
              </div>
            ) : (
              <StudioSteps
                items={sections}
                current={activeSection}
                choose={(i) =>
                  choose(
                    activeSection === "photos" && sections[i].id === "venue"
                      ? "couple"
                      : sections[i].id,
                  )
                }
                review={() => choose("review")}
              />
            )}
          </div>
          {activeSection === "review" &&
            checkoutUrl &&
            (dirty || busy || mediaBusy) && (
              <p className="ux-studio-checkout-note">
                Save your changes before continuing to{" "}
                {checkoutLabel === "Test checkout"
                  ? "Test Mode checkout"
                  : "checkout"}
                .
              </p>
            )}
          {activeSection === "review" &&
            checkoutUrl &&
            !dirty &&
            !busy &&
            !mediaBusy &&
            (cartDismissed ? (
              <CartButton id={saved.id} />
            ) : (
              <Link className="yv4-button" href="/cart">
                View cart
              </Link>
            ))}
        </div>
        {inlinePreview && phone && (
          <aside className="studio-live" aria-label="Live invitation preview">
            <div className="personal-live-top">
              <button
                type="button"
                title="Open full preview"
                aria-label="Open full preview"
                disabled={Boolean(busy) || mediaBusy}
                id="studio-preview-live"
                onClick={showPreview}
              >
                <V4Icon name="expand" size={18} />
              </button>
            </div>
            <GuestDevicePreview
              title={templateName}
              templateKey={saved.templateKey}
              section={
                activeSection === "review"
                  ? reviewSection
                  : activeSection === "photos" && photoTarget
                    ? (placement(photoTarget.field)?.panel ??
                      (photoTarget.field === "coverImage"
                        ? coverPanel
                        : namedPanel(
                            key,
                            photoTarget.field.split(".")[2] ?? "",
                          )))
                    : activeSection
              }
              navigation={navigation}
              scene={placement(photoTarget?.field)?.scene}
              photo={photoTarget?.source}
            >
              <LiveInvitation
                {...frames}
                existingInvitation
                templateId={saved.templateKey}
                invitation={phone}
                privateDraftId={saved.id}
                embedded
              />
            </GuestDevicePreview>
            <div className="personal-caption">
              <em>{templateName}</em>
              <span />
              Scroll to explore
            </div>
          </aside>
        )}
      </div>
    </StudioShell>
  );
  return (
    <WeddingWindow.Provider
      value={{
        ...bounds,
        index: quick ? primary : wedding,
        id: mainEvent?.id,
        zone: displayZone,
      }}
    >
      {editor}
    </WeddingWindow.Provider>
  );
}
