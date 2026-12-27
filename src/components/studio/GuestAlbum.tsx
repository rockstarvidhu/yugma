"use client";
import { useEffect, useRef, useState } from "react";
import {
  IMAGE_TYPES,
  imageTypeSchema,
  MAX_ORIGINAL_PHOTO_MB,
} from "@/lib/media/contract";
import type { InvitationImage } from "@/lib/invitation-schema";
import { PhotoControls } from "./PhotoControls";

export function photoTitles(slug: string, events: string[] = []) {
  const more = (name: string, count: number) =>
    Array.from({ length: count }, (_, i) => name + " " + (i + 1));
  switch (slug) {
    case "the-long-way":
      return [
        "Couple portrait",
        "First partner portrait",
        "Second partner portrait",
      ];
    case "under-the-same-sky":
      return ["Letter portrait", "Photo beside the venue"];
    case "mazha":
      return [
        "Our story · First frame",
        "Our story · Middle frame",
        "Our story · Last frame",
      ];
    case "noor":
      return [
        "First memory",
        "Second memory",
        "Third memory",
        "Fourth memory",
        "Venue photo",
      ];
    case "wedding-gazette":
      return [
        "Front page",
        "Our story",
        "Wedding feature",
        ...more("Album photo", 4),
      ];
    case "after-hours":
      return [
        "Cover portrait",
        "Letter photo",
        "Closing portrait",
        "Evening photo",
        "Dress code photo",
        ...events.map((t, i) => "Celebration " + (i + 1) + " · " + t),
      ];
    case "all-of-us":
      return ["Opening portrait", ...more("Album memory", 17)];
    case "contact-sheet":
      return [
        "Opening frame",
        "First partner portrait",
        "Second partner portrait",
        ...more("Film frame", 17),
      ];
    case "wedding-issue":
      return [
        "Magazine cover",
        "Letter portrait",
        "Photo essay · First frame",
        "Photo essay · Second frame",
        "Photo essay · Third frame",
        ...more("Feature photo", 15),
      ];
    default:
      return more("Album photo", 5);
  }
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
  function select(input: HTMLInputElement, index?: number) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    const available =
      index === undefined
        ? labels.map((_, i) => i).filter((i) => !slots[i])
        : [index];
    if (files.length > available.length) {
      setError(
        "Only " +
          available.length +
          " empty photo slots remain. Replace an individual photo to change it.",
      );
      return;
    }
    if (
      files.some(
        (f) =>
          !imageTypeSchema.safeParse(f.type).success ||
          !f.size ||
          f.size > MAX_ORIGINAL_PHOTO_MB * 1024 * 1024,
      )
    ) {
      setError(
        "Choose JPEG, PNG or WebP photos up to " +
          MAX_ORIGINAL_PHOTO_MB +
          " MB each.",
      );
      return;
    }
    const next = { ...slots };
    files.forEach((file, n) => {
      const i = available[n],
        previous = urls.current.get(i);
      const src = URL.createObjectURL(file);
      urls.current.set(i, src);
      if (previous) URL.revokeObjectURL(previous);
      next[i] = { file, image: { src, alt: labels[i] } };
    });
    setError("");
    setActive(available[0]);
    setSlots(next);
  }
  const entries = Object.values(slots);
  const images = entries.map((e) => e.image);
  const focused = active === undefined ? undefined : slots[active]?.image;
  const controls = (
    <div className="ux-guest-field-group">
      <label>
        Add multiple photos
        <input
          ref={picker}
          type="file"
          multiple
          accept={IMAGE_TYPES.join(",")}
          disabled={images.length >= labels.length}
          onChange={(e) => select(e.currentTarget)}
        />
      </label>
      <p className="text-sm" role="status">
        {images.length} of {labels.length} photos selected. New photos fill
        empty spaces in order.
      </p>
      {error && <p role="alert">{error}</p>}
      {labels.map((label, i) => {
        const item = slots[i];
        return (
          <fieldset
            key={i}
            data-photo-src={item?.image.src}
            className="guest-photo-slot"
          >
            <legend>{label}</legend>
            <label>
              {item ? "Replace" : "Choose"} {label.toLowerCase()}
              <input
                type="file"
                accept={IMAGE_TYPES.join(",")}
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
      })}
      {images.length > 0 && (
        <button type="button" className="yv4-button" onClick={() => clear()}>
          Restore sample photos
        </button>
      )}
    </div>
  );
  return {
    controls,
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
