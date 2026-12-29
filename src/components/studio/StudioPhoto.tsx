"use client";

import { PhotoPicker } from "@/components/studio/PhotoPicker";
import { useEffect, useRef, useState } from "react";
import { CoverPhoto } from "@/components/invitation/CoverPhoto";
import { V4Icon } from "../storefront/V4Icon";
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

type Photo = NonNullable<InvitationDraft["coverImage"]>;
type Selection = { file: File; assetId?: string };
const center = { x: 0.5, y: 0.5 };
const defaultAlt = "Wedding cover photograph";

export function StudioPhoto({
  draftId,
  field = "coverImage",
  label = "Cover photo",
  photo,
  required = false,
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
  required?: boolean;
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
  const issue =
    issues[field] ??
    issues[field + ".src"] ??
    issues[field + ".alt"] ??
    issues[field + ".caption"];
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
      data-missing={required && !current ? "true" : undefined}
      disabled={disabled && !uploading}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest("dialog"))
          onTarget?.(field, display);
      }}
      onFocus={(e) => {
        if (!e.target.closest("dialog")) onTarget?.(field, display);
      }}
    >
      <legend className="sr-only">
        {label} ({required ? "required" : "optional"})
      </legend>
      <div className="studio-grid">
        {!display && (
          <div className="personal-placeholder">
            <V4Icon name="photo" size={23} />
          </div>
        )}
        <div className="personal-slot">
          {label}
          <small>{required ? "Required" : "Optional"}</small>
        </div>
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
        <div className="photo-actions" data-uploading={uploading}>
          {available ? (
            <div
              className="studio-field"
              hidden={uploading}
              title={current ? "Replace photo" : "Add photo"}
            >
              <label className="sr-only" htmlFor={`${prefix}-file`}>
                {`${current ? "Replace" : "Choose"} ${lowerLabel}`}
              </label>
              <PhotoPicker
                id={`${prefix}-file`}
                ref={input}
                data-replace={current ? "true" : undefined}
                aria-describedby={
                  failure
                    ? `${prefix}-error`
                    : issue
                      ? `${prefix}-issue`
                      : undefined
                }
                aria-invalid={failure || issue ? true : undefined}
                aria-required={required}
                disabled={uploading}
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void select({ file });
                }}
              >
                {current && <V4Icon name="edit" size={17} />}
              </PhotoPicker>
            </div>
          ) : (
            <p className="text-sm">Photo uploads are currently unavailable.</p>
          )}
          <span aria-live="polite" className="sr-only">
            {notice}
          </span>
          {uploading && (
            <div className="photo-progress" role="status">
              <span>
                {progress === "preparing"
                  ? "Preparing photo…"
                  : "Uploading photo…"}
              </span>
              <progress
                aria-label={label + " upload progress"}
                value={
                  typeof progress === "number"
                    ? progress
                    : progress === "verifying"
                      ? 100
                      : undefined
                }
                max={100}
              />
            </div>
          )}
          {!uploading && (
            <>
              {current && photo && (
                <PhotoControls
                  src={current.src}
                  disabled={disabled || uploading}
                  value={focal}
                  onChange={crop}
                />
              )}
            </>
          )}
          {failure && (
            <p id={`${prefix}-error`} role="alert" className="studio-error">
              {failure}
            </p>
          )}
          <>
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
            {current && !uploading && (
              <Button
                className="photo-remove"
                title="Remove"
                aria-label={"Remove " + lowerLabel}
                variant="ghost"
                disabled={disabled || uploading}
                onClick={() => {
                  setFailure("");
                  setRetry(undefined);
                  setFailedSource(undefined);
                  onChange(undefined);

                  setNotice("Photo removed.");
                  input.current?.focus({ preventScroll: true });
                  onTarget?.(field);
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                </svg>
              </Button>
            )}
          </>
        </div>
      </div>
      {issue && (
        <p id={`${prefix}-issue`} role="alert" className="studio-error">
          {issue}
        </p>
      )}
    </fieldset>
  );
}
