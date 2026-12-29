"use client";
import { useRef, useState } from "react";
import { draftIdSchema } from "@/lib/drafts/contract";
import type { InvitationDraft } from "@/lib/invitation-schema";
import { MAX_MUSIC_BYTES, musicError, mp3Frames } from "@/lib/media/music";
import "./studio-music.css";
type Music = NonNullable<InvitationDraft["music"]>;

export async function sendMusic(draftId: string, file: File) {
  const response = await fetch(`/api/drafts/${draftId}/music`, {
    method: "POST",
    body: file,
    headers: { "Content-Type": "audio/mpeg" },
    signal: AbortSignal.timeout(90000),
  });
  const result = await response.json();
  if (!response.ok)
    return {
      error: String(result.message || "Upload failed. Please try again."),
    };
  return { uploadId: draftIdSchema.parse(result.id) };
}

export function StudioMusic({
  local,
  draftId,
  music = { enabled: true },
  available,
  disabled,
  change,
  trackUpload,
}: {
  draftId?: string;
  local?: { file?: File; select: (file: File) => void };
  music?: Music;
  available: boolean;
  disabled: boolean;
  change: (music: Music) => void;
  trackUpload: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<{ id: string; name: string }>();
  const [error, setError] = useState("");
  const hasFile = Boolean(music.uploadId || local?.file);
  const custom = Boolean(music.useUpload && hasFile);
  async function upload(file: File) {
    setError("");
    if (
      !/\.mp3$/i.test(file.name) ||
      !file.size ||
      file.size > MAX_MUSIC_BYTES
    ) {
      setError(musicError);
      return;
    }
    setUploading(true);
    trackUpload(true);
    try {
      if (local) {
        if (!mp3Frames(new Uint8Array(await file.arrayBuffer()))) {
          setError(musicError);
          return;
        }
        local.select(file);
        change({ enabled: true, useUpload: true });
        return;
      }
      if (!draftId) return;
      const result = await sendMusic(draftId, file);
      if (!result.uploadId) {
        setError(result.error ?? musicError);
        return;
      }
      const uploadId = result.uploadId;
      setUploaded({ id: uploadId, name: file.name });
      change({ enabled: true, useUpload: true, uploadId });
    } catch {
      setError(
        "Music could not be uploaded. Check your connection and try again.",
      );
    } finally {
      trackUpload(false);
      setUploading(false);
    }
  }
  return (
    <div className="studio-music">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={music.enabled}
          disabled={disabled}
          onChange={(e) =>
            change({ ...music, enabled: e.currentTarget.checked })
          }
        />
        Play background music
      </label>
      {music.enabled && (
        <>
          <div className="music-options">
            <label data-selected={!custom}>
              <input
                type="radio"
                name="track"
                checked={!custom}
                disabled={disabled}
                onChange={() => {
                  setError("");
                  change({ ...music, useUpload: false });
                }}
              />
              <span>
                Template music<small>The original music from the demo</small>
              </span>
            </label>
            {hasFile && (
              <label data-selected={custom}>
                <input
                  type="radio"
                  name="track"
                  checked={custom}
                  disabled={disabled}
                  onChange={() => {
                    setError("");
                    change({ ...music, useUpload: true });
                  }}
                />
                <span>
                  My music<small>Your uploaded MP3</small>
                </span>
              </label>
            )}
          </div>
          <input
            hidden
            type="file"
            accept="audio/mpeg,.mp3"
            ref={input}
            disabled={disabled || !available}
            aria-label="Choose MP3"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void upload(file);
            }}
          />
          <div className="music-upload">
            <button
              type="button"
              className="yv4-button"
              disabled={disabled || !available}
              onClick={() => input.current?.click()}
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" />
              </svg>
              {uploading
                ? "Uploading…"
                : hasFile
                  ? "Replace my music"
                  : "Upload my music"}
            </button>
            <span>MP3 · Up to 4 MB</span>
          </div>
          {error && <p role="alert">{error}</p>}
          <div
            className="music-upload-status"
            aria-live="polite"
            aria-atomic="true"
          >
            {!available ? (
              "Music uploads are currently unavailable."
            ) : uploading ? (
              "Uploading music…"
            ) : !error && hasFile ? (
              <>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <circle cx="10" cy="10" r="9" />
                  <path
                    d="m5.6 10 3 3 5.8-6"
                    fill="none"
                    stroke="white"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>
                  {local?.file
                    ? "Selected · " + local.file.name
                    : "Music uploaded"}
                  {uploaded && uploaded.id === music.uploadId && (
                    <>
                      {" "}
                      · <bdi>{uploaded.name}</bdi>
                    </>
                  )}
                </span>
              </>
            ) : null}
          </div>
          <p className="text-sm">
            Your selection plays when you open the preview or your guests open
            the invitation.
          </p>
        </>
      )}
    </div>
  );
}
