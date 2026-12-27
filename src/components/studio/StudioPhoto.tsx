"use client";

import { PhotoPicker } from "@/components/studio/PhotoPicker";
import {
  createContext,
  useContext,
  useLayoutEffect,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { CoverPhoto } from "@/components/invitation/CoverPhoto";
import { Button } from "@/components/ui/Button";
import { resolveCoverPhoto, type CoverPhotoSource } from "@/lib/cover-photo";
import {
  draftMediaPath,
  privatePhotoId,
  privatePhotoReference,
} from "@/lib/media/contract";
import { preparePhotoPreview } from "@/lib/media/prepare-photo";
import {
  PhotoVerificationError,
  uploadPrivatePhoto,
} from "@/lib/media/upload-client";
import type { FocalPosition, InvitationDraft } from "@/lib/invitation-schema";
import { PhotoControls } from "./PhotoControls";
import { StudioField } from "./StudioField";

type Photo = NonNullable<InvitationDraft["coverImage"]>;
type Selection = { file: File; assetId?: string };
const center = { x: 0.5, y: 0.5 };
const defaultAlt = "Wedding cover photograph";

type UploadSlot = {
  field: string;
  upload: (file: File) => Promise<boolean | undefined>;
};
const SlotContext = createContext<Map<HTMLInputElement, UploadSlot> | null>(
  null,
);
export function PhotoBatch({
  total,
  count,
  children,
  disabled,
}: {
  total?: number;
  count: number;
  children: ReactNode;
  disabled: boolean;
}) {
  const [slots] = useState(() => new Map<HTMLInputElement, UploadSlot>());
  const [message, setMessage] = useState("");
  const [running, setRunning] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  async function add(files: File[]) {
    if (!files.length || disabled || running) return;
    setRunning(true);
    const done = new Set<string>();
    try {
      for (const file of files) {
        const next = Array.from(
          root.current?.querySelectorAll<HTMLInputElement>(
            "input[type=file]",
          ) ?? [],
        )
          .map((el) => slots.get(el))
          .find((item) => item && !done.has(item.field));
        if (!next) {
          setMessage(
            `No more empty slots. ${files.length - done.size} photos were not added.`,
          );
          return;
        }
        setMessage(`Adding photo ${done.size + 1} of ${files.length}…`);
        if (!(await next.upload(file))) {
          setMessage(
            `Stopped after ${done.size} of ${files.length} photos. Check the selected slot.`,
          );
          return;
        }
        done.add(next.field);
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => resolve()),
        );
      }
      setMessage(`${done.size} photos added.`);
    } finally {
      setRunning(false);
    }
  }
  return (
    <SlotContext.Provider value={slots}>
      <div className="studio-field">
        <label htmlFor="studio-batch">Add multiple photos</label>
        <PhotoPicker
          id="studio-batch"
          multiple
          disabled={disabled || running}
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = "";
            void add(files);
          }}
        />
        <p aria-live="polite" className="text-sm">
          {!message && total && count <= total
            ? `${count} of ${total} photos selected. `
            : null}
          {message || "New photos fill empty spaces in order."}
        </p>
      </div>
      <div ref={root} className="studio-photo-list">
        {children}
      </div>
    </SlotContext.Provider>
  );
}
export function StudioPhoto({
  draftId,
  field = "coverImage",
  label = "Cover photo",
  photo,
  available,
  disabled,
  issues,
  onChange,
  onBusy,
  onTarget,
}: {
  draftId: string;
  field?: string;
  label?: string;
  photo?: Photo;
  available: boolean;
  disabled: boolean;
  issues: Record<string, string>;
  onChange: (photo?: Photo) => void;
  onTarget?: (
    field: string,
    source?: CoverPhotoSource,
    complete?: boolean,
  ) => void;
  onBusy: (busy: boolean) => void;
}) {
  const prefix =
    field === "coverImage"
      ? "studio-photo"
      : `studio-${field.replaceAll(".", "-")}`;
  const lowerLabel = label.toLowerCase();
  const description =
    field === "coverImage" && label === "Cover photo" ? defaultAlt : label;
  const input = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef(false);
  const running = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<
    number | "preparing" | "verifying"
  >();
  const [candidate, setCandidate] = useState<CoverPhotoSource>();
  const [retry, setRetry] = useState<Selection>();
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [failedSource, setFailedSource] = useState<string>();
  const uploading = progress !== undefined;
  const id = privatePhotoId(photo?.src);
  const current =
    id && photo
      ? {
          ...photo,
          src: draftMediaPath(draftId, id),
          alt: photo.alt.trim() || description,
        }
      : resolveCoverPhoto(photo);
  const display = candidate ?? current;
  const unavailable = display && failedSource === display.src;
  const focal = photo?.focalPosition ?? center;
  const fieldIssues = {
    ...issues,
    [`${field}.alt`]: issues[`${field}.alt`] ?? issues[`${field}.src`],
  };

  useEffect(
    () => () => {
      const active = running.current;
      running.current = null;
      active?.abort();
    },
    [],
  );

  useEffect(() => {
    if (uploading || !restoreFocus.current) return;
    restoreFocus.current = false;
    input.current?.focus({ preventScroll: true });
  }, [uploading]);

  const slots = useContext(SlotContext);
  useLayoutEffect(() => {
    const el = input.current;
    if (!slots || !el || photo || disabled || !available) return;
    slots.set(el, { field, upload: (file) => select({ file }) });
    return () => {
      slots.delete(el);
    };
  });
  async function select(selection: Selection) {
    if (disabled || !available || running.current) return;

    const controller = new AbortController();
    const { signal } = controller;
    const { file, assetId } = selection;
    running.current = controller;
    onTarget?.(field, current);
    onBusy(true);
    setProgress("preparing");
    setRetry(undefined);
    setFailure("");
    setNotice("");
    let prepared: Awaited<ReturnType<typeof preparePhotoPreview>> | undefined;
    try {
      prepared = await preparePhotoPreview(file, signal);
      signal.throwIfAborted();
      onTarget?.(field, { src: prepared.src, alt: label }, true);
      setCandidate({
        src: prepared.src,
        alt:
          field === "coverImage"
            ? "Selected cover photograph"
            : `Selected ${lowerLabel}`,
      });
      setProgress(assetId ? "verifying" : 0);
      const verified = await uploadPrivatePhoto(
        draftId,
        prepared.file,
        signal,
        setProgress,
        assetId,
      );
      signal.throwIfAborted();
      onTarget?.(
        field,
        { src: draftMediaPath(draftId, verified), alt: description },
        true,
      );
      onChange({
        src: privatePhotoReference(verified),
        alt: description,
        focalPosition: center,
      });
      setNotice("Photo ready. Save the draft to keep it.");
      return true;
    } catch (error) {
      if (running.current !== controller) return;
      onTarget?.(field, current, true);
      if (signal.aborted) setNotice("Upload cancelled.");
      else {
        setFailure(
          error instanceof Error ? error.message : "Couldn’t upload the photo.",
        );
        if (prepared)
          setRetry({
            file: prepared.file,
            assetId:
              error instanceof PhotoVerificationError
                ? error.assetId
                : undefined,
          });
      }
    } finally {
      if (prepared) URL.revokeObjectURL(prepared.src);
      if (running.current === controller) {
        running.current = null;
        setCandidate(undefined);
        setProgress(undefined);
        onBusy(false);
      }
    }
  }

  function crop(focalPosition: FocalPosition) {
    if (photo) {
      onTarget?.(field, current && { ...current, focalPosition });
      onChange({ ...photo, focalPosition });
    }
  }

  return (
    <fieldset
      className="studio-events"
      data-photo-field={field}
      disabled={disabled}
      onPointerDown={() => onTarget?.(field, display)}
      onFocus={() => onTarget?.(field, display)}
    >
      <legend>{label} (optional)</legend>
      <div className="studio-grid">
        {display && (
          <div className="heirloom-cover studio-cover-window">
            {display && !unavailable && (
              <CoverPhoto
                key={display.src}
                photo={display}
                privateAsset={Boolean(id || candidate)}
                onUnavailable={() => setFailedSource(display.src)}
              />
            )}
            <div className="heirloom-cover__veil" aria-hidden="true" />

            {unavailable && <span>{label} preview unavailable</span>}
          </div>
        )}
        <div className="studio-events">
          {available ? (
            <div className="studio-field">
              <label htmlFor={`${prefix}-file`}>
                {`${current ? "Replace" : "Choose"} ${lowerLabel}`}
              </label>
              <PhotoPicker
                id={`${prefix}-file`}
                ref={input}

                aria-describedby={failure ? `${prefix}-error` : undefined}
                aria-invalid={failure ? true : undefined}
                disabled={uploading}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void select({ file });
                }}
              />
            </div>
          ) : (
            <p className="text-sm">Photo uploads are currently unavailable.</p>
          )}
          <p aria-live="polite" className="text-sm">
            {progress === "preparing"
              ? "Preparing photo…"
              : progress === "verifying"
                ? "Verifying photo…"
                : typeof progress === "number"
                  ? "Uploading photo…"
                  : notice}
          </p>
          {typeof progress === "number" && (
            <progress
              aria-label={`${label} upload progress`}
              value={progress}
              max={100}
            />
          )}
          {failure && (
            <p id={`${prefix}-error`} role="alert" className="studio-error">
              {failure}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {uploading && (
              <Button
                variant="secondary"
                onClick={() => {
                  restoreFocus.current = true;
                  running.current?.abort();
                }}
              >
                Cancel upload
              </Button>
            )}
            {retry && (
              <Button variant="secondary" onClick={() => void select(retry)}>
                {retry.assetId
                  ? "Retry photo verification"
                  : "Retry photo upload"}
              </Button>
            )}
            {unavailable && !uploading && (
              <Button
                variant="secondary"
                onClick={() => setFailedSource(undefined)}
              >
                Retry {field === "coverImage" ? "cover" : lowerLabel} preview
              </Button>
            )}
            {current && (
              <Button
                variant="ghost"
                disabled={disabled || uploading}
                onClick={() => {
                  setFailure("");
                  setRetry(undefined);
                  setFailedSource(undefined);
                  onChange(undefined);

                  setNotice(
                    "Photo removed. Save the draft to keep this change.",
                  );
                  input.current?.focus({ preventScroll: true });
                  onTarget?.(field);
                }}
              >
                Remove {lowerLabel}
              </Button>
            )}
          </div>
        </div>
      </div>
      {current && photo && (
        <>
          <StudioField
            path={`${field}.alt`}
            label="Photo description"
            value={photo.alt}
            onChange={(alt) => onChange({ ...photo, alt })}
            issues={fieldIssues}
            disabled={uploading}
            hint="Describe what the photo shows for guests who use screen readers."
          />
          {field !== "coverImage" && (
            <StudioField
              path={`${field}.caption`}
              label="Photo caption"
              value={photo.caption}
              onChange={(caption) => onChange({ ...photo, caption })}
              disabled={uploading}
              issues={issues}
            />
          )}
          <PhotoControls
            prefix={prefix}
            disabled={uploading}
            value={focal}
            onChange={crop}
          />
          <div>
            <Button
              variant="secondary"
              disabled={uploading}
              onClick={() => crop(center)}
            >
              Center photo
            </Button>
          </div>
        </>
      )}
    </fieldset>
  );
}
