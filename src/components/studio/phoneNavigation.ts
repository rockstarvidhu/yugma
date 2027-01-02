"use client";

import { createContext, useContext } from "react";
import { scrollInsidePreview } from "./StudioPreviewScenes";

export const PhonePhoto = createContext<string | undefined>(undefined);
export function usePhonePhoto() {
  return useContext(PhonePhoto);
}
const PhoneSection = createContext<string | null>(null);
export const PhoneSectionProvider = PhoneSection.Provider;
export function usePhoneSection() {
  return useContext(PhoneSection);
}

// The embedded editor has one continuous invitation. Full previews retain
// their own opening sequences and navigation.
const scenes: Record<string, Record<string, string>> = {
  noor: {
    content: ".nr-formal",
    celebrations: ".nr-events",
    venue: ".nr-venue",
    photos: ".nr-gallery",
    rsvp: ".nr-rsvp",
  },
  mazha: {
    content: ".mazha-stationery,.lake-formal",
    celebrations: ".mazha-festivities,.lake-steps",
    venue: ".mazha-venue,.lake-venue",
    photos: ".mazha-gallery,.lake-story",
    rsvp: ".mazha-rsvp,.lake-reply",
  },
  "temple-vows": {
    content: ".tv-partners",
    celebrations: ".tv-events",
    venue: ".tv-venue",
    photos: ".tv-album",
  },
  "the-terrace": {
    couple: ".terrace-couple",
    content: ".terrace-story",
    celebrations: ".terrace-celebration",
    venue: ".terrace-venue",
    photos: ".terrace-album",
  },
  nayanakavya: {
    couple: "#home",
    content: "#story",
    celebrations: "#events",
    venue: "#events .entre-event-venue",
    photos: "#gallery",
    rsvp: "#rsvp",
  },
  "vow-in-velvet": {
    couple: ".bp-announcement",
    content: ".bp-story",
    celebrations: ".bp-events",
    venue: ".bp-event .bp-action",
    photos: ".bp-album",
  },
  "scribbled-with-love": {
    content: '[data-swl-scene="story"]',
    celebrations: '[data-swl-scene="events"]',
    venue: ".swl-itinerary li",
    photos: '[data-swl-scene="gallery"]',
  },
  kalyani: {
    content: ".encore-stage",
    celebrations: ".encore-events",
    venue: ".encore-events li",
    photos: ".encore-lockets",
    rsvp: ".mazha-rsvp",
  },
  "after-hours": {
    content: "#invitation",
    celebrations: "#programme",
    venue: "#venue",
    rsvp: "#reply",
  },
  "all-of-us": {
    content: "#letter",
    celebrations: ".events",
    venue: "#place",
    photos: "#album",
  },
  "contact-sheet": {
    content: ".intro",
    celebrations: "#events",
    venue: ".place",
    photos: ".prints",
  },
  "under-the-same-sky": {
    content: "#letter",
    celebrations: "#celebrations",
    venue: "#place",
    photos: "#place",
  },
  "wedding-issue": {
    content: "#letter",
    celebrations: "#events",
    venue: "#venue",
    photos: "#story",
  },
  "wedding-gazette": {
    content: "#story",
    celebrations: "#weekend",
    venue: "#weekend .notice",
    photos: "#album",
  },
  "the-long-way": {
    content: "#invitation",
    photos: "#couple-portrait, .couple-frame",
    celebrations: "#celebrations",
    venue: "#venue",
  },
};

function samePhoto(image: HTMLImageElement, source: string) {
  if (image.getAttribute("src") === source || image.src === source) return true;
  try {
    const original = new URL(source, window.location.href);
    const displayed = new URL(image.src, window.location.href);
    if (displayed.href === original.href) return true;
    if (
      displayed.origin !== window.location.origin ||
      displayed.pathname !== "/_next/image"
    )
      return false;
    const url = displayed.searchParams.get("url");
    return !!url && new URL(url, window.location.href).href === original.href;
  } catch {
    return false;
  }
}

export function followSection(
  root: HTMLElement,
  templateKey: string,
  section: string,
  scene?: string,
  photoSrc?: string,
) {
  const viewport = root.querySelector<HTMLElement>(".guest-device-content");
  if (!viewport) return;
  if (templateKey === "baptism" && section !== "rsvp") {
    viewport.scrollTo?.({ top: 0, behavior: "instant" });
    return;
  }
  const selector =
    scene ??
    scenes[templateKey]?.[section] ??
    (section === "rsvp"
      ? ".studio-rsvp,.mazha-rsvp,[id*=rsvp]"
      : section === "photos"
        ? "figure:last-of-type"
        : undefined);
  if (
    !photoSrc &&
    !selector &&
    !["couple", "settings", "music", "content"].includes(section)
  )
    return;
  const behavior = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    ?.matches
    ? "instant"
    : "smooth";
  let frame: number;
  let observer: MutationObserver | undefined;
  let layout: ResizeObserver | undefined;
  let settle: number | undefined;
  function schedule() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!viewport) return;
      const nested =
        viewport.querySelector<HTMLIFrameElement>(":scope > iframe");
      const doc =
        section === "rsvp" && viewport.querySelector(".studio-rsvp")
          ? undefined
          : nested?.contentDocument;
      const scroller = doc
        ? ((doc.scrollingElement ?? doc.documentElement) as HTMLElement)
        : viewport;
      const container = doc ?? viewport;
      if (photoSrc) {
        // Use the rendered asset, not its position in a reordered gallery.
        if (templateKey === "contact-sheet" && doc) {
          doc.dispatchEvent(
            new CustomEvent("sheet-focus", { detail: photoSrc }),
          );
        }
        if (
          templateKey === "all-of-us" &&
          (section === "couple" || section === "photos") &&
          doc &&
          Array.from(
            doc.querySelectorAll<HTMLImageElement>("#sources img"),
          ).some((image) => samePhoto(image, photoSrc))
        ) {
          observer?.disconnect();
          if (viewport.scrollTop)
            viewport.scrollTo?.({ top: 0, behavior: "instant" });
          scroller.scrollTo?.({ top: 0, behavior: "instant" });
          return;
        }
        const photo = Array.from(
          container.querySelectorAll<HTMLImageElement>(
            "img:not(#wall img, #heart img, .cell img, #film img),img[data-current-frame]",
          ),
        ).find(
          (img) =>
            samePhoto(img, photoSrc) &&
            !img.closest('dialog,[role="dialog"],[hidden]') &&
            img.getBoundingClientRect().width > 0,
        );
        if (photo) {
          observer?.disconnect();
          // Portal styles and fonts can finish loading after the first layout.
          if (!layout && typeof ResizeObserver !== "undefined") {
            let initial = true;
            layout = new ResizeObserver(() => {
              if (!initial) schedule();
              initial = false;
            });
            layout.observe(photo);
            layout.observe(scroller);
            if (!doc && viewport.lastElementChild)
              layout.observe(viewport.lastElementChild);
            settle = window.setTimeout(() => layout?.disconnect(), 900);
          }
          if (nested && doc && viewport.scrollTop)
            viewport.scrollTo?.({ top: 0, behavior: "instant" });
          scrollInsidePreview(
            scroller,
            photo.closest<HTMLElement>(".nr-photo-frame") ?? photo,
            "instant",
            true,
          );
        } else {
          // Keep the invitation in place until the inline photo is mounted.
          if (!observer) {
            observer = new MutationObserver(schedule);
            observer.observe(container, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: ["src"],
            });
          }
        }
        return;
      }
      if (nested && doc) viewport.scrollTo?.({ top: 0, behavior });
      if (!selector) {
        scroller.scrollTo?.({ top: 0, behavior });
        return;
      }
      const destination = container.querySelector<HTMLElement>(selector);
      if (destination) {
        observer?.disconnect();
        scrollInsidePreview(scroller, destination, behavior);
      } else if (!observer) {
        // Framed templates mount their React portal after the inner document loads.
        observer = new MutationObserver(schedule);
        observer.observe(container, { childList: true, subtree: true });
      }
    });
  }
  function loaded(event: Event) {
    const node = event.target as Element;
    if (
      node.tagName !== "IFRAME" &&
      !(
        observer &&
        photoSrc &&
        node.tagName === "IMG" &&
        samePhoto(node as HTMLImageElement, photoSrc)
      )
    )
      return;
    observer?.disconnect();
    observer = undefined;
    schedule();
  }
  viewport.addEventListener("load", loaded, true);
  schedule();
  return () => {
    layout?.disconnect();
    window.clearTimeout(settle);
    viewport.removeEventListener("load", loaded, true);
    observer?.disconnect();
    cancelAnimationFrame(frame);
  };
}
