"use client";
import { useEffect, useState, type RefObject } from "react";

export function StudioPreviewScenes({
  viewer,
}: {
  viewer: RefObject<HTMLDivElement | null>;
}) {
  const [scenes, setScenes] = useState<
    { text: string; section: HTMLElement }[]
  >([]);
  const [selected, setSelected] = useState(-1);
  useEffect(() => {
    const sections = [
      ...(viewer.current?.querySelectorAll<HTMLElement>(
        "section[aria-label], section[aria-labelledby]",
      ) ?? []),
    ];
    const next = sections
      .filter(
        (section) =>
          !section.parentElement?.closest(
            "section[aria-label], section[aria-labelledby]",
          ),
      )
      .map((section) => ({
        text:
          section.getAttribute("aria-label") ||
          section.querySelector("h2,h3")?.textContent?.trim() ||
          "",
        section,
      }))
      .filter((scene) => scene.text.length > 0 && scene.text.length <= 54)
      .slice(0, 9);
    const frame = requestAnimationFrame(() => setScenes(next));
    return () => cancelAnimationFrame(frame);
  }, [viewer]);
  if (!scenes.length) return null;
  return (
    <nav className="ux-studio-scene-nav" aria-label="Preview scenes">
      <button
        type="button"
        aria-pressed={selected === -1}
        onClick={() => {
          setSelected(-1);
          window.scrollTo({ top: 0 });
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
            section.scrollIntoView({ block: "start" });
          }}
        >
          {text}
        </button>
      ))}
    </nav>
  );
}
