"use client";
import { KineticText } from "./KineticText";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type CollectionEntry = {
  id: string;
  name: string;
  preview: { src: string; alt: string; width: number; height: number };
  detail?: string;
};
export function InvitationCollection({
  entries,
}: {
  entries: CollectionEntry[];
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = useRef({ x: -1, y: -1 });
  const drag = useRef<{ x: number; left: number } | null>(null);
  const dragged = useRef(false);
  function cancelHover() {
    if (hoverTimer.current !== null) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }
  useEffect(() => cancelHover, []);
  function rememberSelection() {
    const id = entries[active]?.id;
    if (id) history.replaceState({ ...history.state, yugmaCollection: id }, "");
  }
  useEffect(() => {
    const navigation = performance.getEntriesByType?.("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    const el = rail.current;
    if (navigation?.type !== "back_forward" || !el) return;
    const index = entries.findIndex(
      (entry) => entry.id === history.state?.yugmaCollection,
    );
    const target = el.children[index] as HTMLElement | undefined;
    if (target)
      el.scrollTo({
        left: target.offsetLeft - (el.children[0] as HTMLElement).offsetLeft,
        behavior: "instant",
      });
  }, [entries]);
  const multi = entries.length > 1;
  function go(index: number) {
    cancelHover();
    const el = rail.current;
    if (!el) return;
    const target = el.children[index] as HTMLElement | undefined;
    if (!target) return;
    const left = target.offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    el.scrollTo({
      left,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  function sync() {
    const el = rail.current;
    if (!el || !el.children.length) return;
    const origin = (el.children[0] as HTMLElement).offsetLeft + el.scrollLeft;
    let nearest = 0;
    for (let i = 1; i < entries.length; i++) {
      if (
        Math.abs((el.children[i] as HTMLElement).offsetLeft - origin) <
        Math.abs((el.children[nearest] as HTMLElement).offsetLeft - origin)
      )
        nearest = i;
    }
    setActive(nearest);
  }
  return (
    <section
      id="templates"
      className="home-collection"
      aria-labelledby="collection-heading"
      tabIndex={-1}
    >
      <div className="collection-intro" data-reveal>
        <p className="eyebrow">The collection</p>
        <h2 id="collection-heading">
          <KineticText text="Find the one that feels like you." />
        </h2>
      </div>
      {entries.length > 0 ? (
        <div className="collection-display" data-reveal>
          <div
            className="collection-rail"
            ref={rail}
            aria-label="Invitation designs"
            role="region"
            aria-roledescription={multi ? "carousel" : undefined}
            tabIndex={multi ? 0 : undefined}
            onScroll={sync}
            onPointerDown={(e) => {
              cancelHover();
              dragged.current = false;
              if (e.pointerType === "mouse" && e.button === 0)
                drag.current = {
                  x: e.clientX,
                  left: e.currentTarget.scrollLeft,
                };
            }}
            onDragStart={(e) => e.preventDefault()}
            onPointerMove={(e) => {
              if (!drag.current || e.buttons !== 1) return;
              if (Math.abs(e.clientX - drag.current.x) < 7 && !dragged.current)
                return;
              dragged.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              e.currentTarget.dataset.dragging = "true";
              e.currentTarget.scrollLeft =
                drag.current.left + drag.current.x - e.clientX;
            }}
            onPointerUp={(e) => {
              drag.current = null;
              delete e.currentTarget.dataset.dragging;
            }}
            onPointerCancel={(e) => {
              drag.current = null;
              delete e.currentTarget.dataset.dragging;
            }}
            onClickCapture={(e) => {
              if (dragged.current) {
                e.preventDefault();
                e.stopPropagation();
                dragged.current = false;
              }
            }}
            onKeyDown={(e) => {
              if (!multi) return;
              const targets: Record<string, number> = {
                ArrowRight: Math.min(active + 1, entries.length - 1),
                ArrowLeft: Math.max(0, active - 1),
                Home: 0,
                End: entries.length - 1,
              };
              if (Object.hasOwn(targets, e.key)) {
                e.preventDefault();
                go(targets[e.key]);
              }
            }}
          >
            {entries.map((entry, i) => (
              <div
                key={entry.id}
                className="collection-slide"
                data-selected={active === i}
                onPointerMove={(e) => {
                  if (
                    e.buttons ||
                    e.pointerType !== "mouse" ||
                    active === i ||
                    !matchMedia("(hover:hover) and (pointer:fine)").matches
                  )
                    return;
                  if (
                    pointer.current.x === e.clientX &&
                    pointer.current.y === e.clientY
                  )
                    return;
                  pointer.current = { x: e.clientX, y: e.clientY };
                  if (hoverTimer.current === null)
                    hoverTimer.current = setTimeout(() => go(i), 250);
                }}
                onPointerLeave={cancelHover}
                role="group"
                aria-label={
                  entry.name + ", " + (i + 1) + " of " + entries.length
                }
              >
                {entry.detail ? (
                  <a
                    className="collection-art"
                    id={"design-" + entry.id}
                    href={entry.detail}
                    onClick={(e) => {
                      if (active !== i) {
                        e.preventDefault();
                        go(i);
                      } else rememberSelection();
                    }}
                    aria-label={"View " + entry.name + " artwork and details"}
                  >
                    <Image
                      {...entry.preview}
                      style={{
                        viewTransitionName:
                          active === i ? "invitation-" + entry.id : "none",
                      }}
                      alt={entry.preview.alt}
                      sizes="(max-width: 680px) 59vw, 23vw"
                      unoptimized
                    />
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-label={"Select " + entry.name + ", coming soon"}
                    className={"collection-art concept concept-" + entry.id}
                    onClick={() => go(i)}
                  >
                    <Image
                      {...entry.preview}
                      alt=""
                      sizes="(max-width: 680px) 59vw, 23vw"
                      unoptimized
                    />
                    <div>
                      <em>{entry.name}</em>
                      <small>Coming soon</small>
                    </div>
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="collection-caption">
            <div aria-live="polite" aria-atomic="true">
              <em>{entries[active]?.name}</em>
              {entries[active]?.detail ? (
                <a
                  className="collection-discovery"
                  onClick={rememberSelection}
                  href={entries[active].detail}
                >
                  Explore {entries[active].name}{" "}
                  <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <span>Review concept</span>
              )}
            </div>
            {multi && (
              <div className="collection-controls">
                <button
                  type="button"
                  onClick={() => go(active - 1)}
                  disabled={active === 0}
                  aria-label="Previous invitation"
                >
                  ←
                </button>
                <span>
                  {active + 1} / {entries.length}
                </span>
                <button
                  type="button"
                  onClick={() => go(active + 1)}
                  disabled={active === entries.length - 1}
                  aria-label="Next invitation"
                >
                  →
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p>Invitation demos will be available soon.</p>
      )}
    </section>
  );
}
