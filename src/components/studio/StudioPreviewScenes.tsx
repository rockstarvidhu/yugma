"use client";
import { useEffect, useState, type RefObject } from "react";

export function scrollInsidePreview(
  viewport: HTMLElement,
  scene: HTMLElement,
  behavior: ScrollBehavior = "auto",
  center = false,
) {
  let scroller = scene.parentElement;
  while (scroller && scroller !== viewport) {
    if (
      /auto|scroll/.test(getComputedStyle(scroller).overflowY) &&
      scroller.scrollHeight > scroller.clientHeight + 1
    )
      break;
    scroller = scroller.parentElement;
  }
  const target = scroller ?? viewport;
  const documentViewport = target === target.ownerDocument.scrollingElement;
  const top =
    target.scrollTop +
    scene.getBoundingClientRect().top -
    (documentViewport ? 0 : target.getBoundingClientRect().top);
  const offset = center
    ? (target.clientHeight - scene.getBoundingClientRect().height) / 2
    : 0;
  target.scrollTo?.({ top: Math.max(0, top - offset), behavior });
}

export function StudioPreviewScenes({
  viewer,
  contained = false,
}: {
  viewer: RefObject<HTMLDivElement | null>;
  contained?: boolean;
}) {
  const [scenes, setScenes] = useState<
    { text: string; section: HTMLElement }[]
  >([]);
  const [selected, setSelected] = useState(-1);
  useEffect(() => {
    const root = viewer.current;
    if (!root) return;
    let frame: number;
    function readScenes() {
      if (!root) return;
      const sections = [
        ...(root.querySelectorAll<HTMLElement>(
          "section[aria-label], section[aria-labelledby]",
        ) ?? []),
      ];
      const next = sections
        .filter((section) => {
          const parent = section.parentElement?.closest(
            "section[aria-label], section[aria-labelledby]",
          );
          return !parent || !root.contains(parent);
        })
        .map((section) => ({
          text:
            section.getAttribute("aria-label") ||
            section.querySelector("h2,h3")?.textContent?.trim() ||
            "",
          section,
        }))
        .filter((scene) => scene.text.length > 0 && scene.text.length <= 54)
        .slice(0, 9);

      setScenes((previous) =>
        previous.length === next.length &&
        previous.every(
          (scene, index) =>
            scene.section === next[index].section &&
            scene.text === next[index].text,
        )
          ? previous
          : next,
      );
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(readScenes);
    }
    schedule();
    const observer = new MutationObserver(schedule);
    if (contained) observer.observe(root, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [contained, viewer]);
  if (!scenes.length) return null;
  return (
    <nav className="ux-studio-scene-nav" aria-label="Preview scenes">
      <button
        type="button"
        aria-pressed={selected === -1}
        onClick={() => {
          setSelected(-1);
          if (contained) viewer.current?.scrollTo({ top: 0 });
          else window.scrollTo({ top: 0 });
        }}
      >
        Opening
      </button>
      {scenes.map(({ text, section }, index) => (
        <button
          type="button"
          key={`${index}-${text}`}
          aria-pressed={index === selected}
          onClick={() => {
            setSelected(index);
            const viewport = viewer.current;
            if (contained && viewport) {
              scrollInsidePreview(viewport, section);
            } else {
              section.scrollIntoView({ block: "start" });
            }
          }}
        >
          {text}
        </button>
      ))}
    </nav>
  );
}
