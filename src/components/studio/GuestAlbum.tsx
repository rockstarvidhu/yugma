"use client";
import { PhotoPicker } from "@/components/studio/PhotoPicker";
import { useEffect, useRef, useState } from "react";
import { imageTypeSchema, MAX_ORIGINAL_PHOTO_MB } from "@/lib/media/contract";
import type { InvitationImage } from "@/lib/invitation-schema";
import { PhotoControls } from "./PhotoControls";

import { photoPlan } from "./photo-layout";
export function photoTitles(key: string, events: string[] = []) {
  return photoPlan(key, events).map((p) => p.label);
}
type Entry = { file: File; image: InvitationImage };
export function useGuestAlbum(labels: string[]) {
  const [slots, setSlots] = useState<Record<number, Entry>>({});
  const [error, setError] = useState("");
  const [active, setActive] = useState<number>();
  const urls = useRef(new Map<number, string>());
  const picker = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const collection = urls.current;
    return () => {
      collection.forEach((url) => URL.revokeObjectURL(url));
      collection.clear();
    };
  }, []);
  function clear(index?: number) {
    for (const [key, url] of urls.current)
      if (index === undefined || key === index) {
        URL.revokeObjectURL(url);
        urls.current.delete(key);
      }
    setSlots((old) => {
      if (index === undefined) return {};
      const copy = { ...old };
      delete copy[index];
      return copy;
    });
    setError("");
    setActive(undefined);
  }
  function select(input: HTMLInputElement, index: number) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setActive(index);
    if (
      !imageTypeSchema.safeParse(file.type).success ||
      !file.size ||
      file.size > MAX_ORIGINAL_PHOTO_MB * 1_000_000
    ) {
      setError(
        "Choose a JPEG, PNG or WebP up to " + MAX_ORIGINAL_PHOTO_MB + " MB.",
      );
      return;
    }
    const previous = urls.current.get(index);
    const src = URL.createObjectURL(file);
    urls.current.set(index, src);
    if (previous) URL.revokeObjectURL(previous);
    setSlots((old) => ({
      ...old,
      [index]: { file, image: { src, alt: labels[index] } },
    }));
    setError("");
  }
  function remap(position: (index: number) => number) {
    const next: Record<number, Entry> = {};
    urls.current.clear();
    for (const [key, item] of Object.entries(slots)) {
      const i = position(Number(key));
      if (i < 0) URL.revokeObjectURL(item.image.src);
      else {
        next[i] = item;
        urls.current.set(i, item.image.src);
      }
    }
    setSlots(next);
    setError("");
    setActive(undefined);
  }
  const entries = Object.values(slots);
  const images = entries.map((e) => e.image);
  const focused = active === undefined ? undefined : slots[active]?.image;
  function field(i: number, scene?: string) {
    const label = labels[i];
    const item = slots[i];
    return (
      <fieldset
        key={i}
        data-preview-scene={scene}
        data-photo-src={item?.image.src}
        className="guest-photo-slot"
      >
        <legend>
          {label} <small>Optional</small>
        </legend>
        {error && active === i && <p role="alert">{error}</p>}
        <label>
          <span className="sr-only">
            {item ? "Replace" : "Choose"} {label.toLowerCase()}
          </span>
          <PhotoPicker
            ref={i === 0 ? picker : undefined}
            data-replace={item ? "true" : undefined}
            onChange={(e) => select(e.currentTarget, i)}
          />
        </label>
        {item && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- Browser-local file preview. */}
            <img
              className="guest-photo-thumb"
              alt={label}
              src={item.image.src}
            />
            <PhotoControls
              src={item.image.src}
              value={item.image.focalPosition}
              onChange={(focalPosition) =>
                setSlots((previous) => ({
                  ...previous,
                  [i]: { ...item, image: { ...item.image, focalPosition } },
                }))
              }
            />
            <button
              type="button"
              className="yv4-button"
              onClick={() => clear(i)}
            >
              Remove {label.toLowerCase()}
            </button>
          </>
        )}
      </fieldset>
    );
  }
  return {
    field,
    remap,
    controls: labels.map((_, i) => field(i)),
    images,
    slots,
    files: entries.map((e) => e.file),
    focused: focused
      ? [focused, ...images.filter((p) => p !== focused)]
      : images,
    error,
    picker,
    clear,
  };
}
