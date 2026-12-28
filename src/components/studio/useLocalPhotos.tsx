"use client";
import { PhotoPicker } from "@/components/studio/PhotoPicker";
import { useEffect, useRef, useState } from "react";

import { preparePhotoPreview } from "@/lib/media/prepare-photo";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { PhotoControls } from "./PhotoControls";

// Guest uploads live only in this tab, independently of incomplete text fields.
export function useLocalPhotos<Slot extends string>(maxBytes?: number) {
  const [photos, setPhotos] = useState<Partial<Record<Slot, CoverPhotoSource>>>(
    {},
  );
  const [current, setCurrent] = useState<Slot>();
  const [problem, setProblem] = useState("");
  const active = useRef<AbortController | null>(null);
  const urls = useRef(new Map<Slot, string>());
  const [applying, setApplying] = useState(false);
  useEffect(() => {
    const saved = urls.current;
    return () => {
      active.current?.abort();
      saved.forEach((url) => URL.revokeObjectURL(url));
      saved.clear();
    };
  }, []);
  function replace(slot: Slot, photo?: CoverPhotoSource) {
    const old = urls.current.get(slot);
    if (old) URL.revokeObjectURL(old);
    urls.current.delete(slot);
    if (photo) urls.current.set(slot, photo.src);
    setPhotos((previous) => {
      const next = { ...previous };
      if (photo) next[slot] = photo;
      else delete next[slot];
      return next;
    });
    setCurrent(slot);
  }
  async function choose(slot: Slot, file: File, alt: string) {
    if (active.current) return;
    setProblem("");
    if (maxBytes && file.size > maxBytes) {
      setProblem("Choose a photo up to " + maxBytes / 1024 / 1024 + " MB.");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setApplying(true);
    try {
      const { src } = await preparePhotoPreview(file, controller.signal);
      if (controller.signal.aborted) {
        URL.revokeObjectURL(src);
        return;
      }
      replace(slot, { src, alt });
    } catch (error) {
      if (!controller.signal.aborted)
        setProblem(
          error instanceof Error
            ? error.message
            : "Choose a readable photograph.",
        );
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setApplying(false);
    }
  }
  function field(slot: Slot, label: string) {
    const photo = photos[slot];
    return (
      <div className="guest-photo-slot" key={slot} data-photo-src={photo?.src}>
        <label>
          {label}
          <PhotoPicker
            limit={maxBytes}
            name={slot}
            disabled={applying}
            data-replace={photo ? "true" : undefined}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (file) void choose(slot, file, label);
            }}
          />
        </label>
        {photo && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- Temporary file preview. */}
            <img className="guest-photo-thumb" src={photo.src} alt={label} />
            <PhotoControls
              src={photo.src}
              value={photo.focalPosition}
              disabled={applying}
              onChange={(focalPosition) =>
                setPhotos((previous) => ({
                  ...previous,
                  [slot]: { ...photo, focalPosition },
                }))
              }
            />
            <button
              type="button"
              disabled={applying}
              onClick={() => replace(slot)}
            >
              Use sample {label.toLowerCase()}
            </button>
          </>
        )}
      </div>
    );
  }
  const list: CoverPhotoSource[] = Object.values(photos);
  return {
    photos,
    applying,
    field,
    problem,
    localPhotos: current ? [photos[current], ...list] : list,
  };
}
