import { useId, useRef, useState, type PointerEvent } from "react";
import type { FocalPosition } from "@/lib/invitation-schema";
import "./photo-crop.css";

const clamp = (x: number, max = 1) => Math.max(0, Math.min(max, x));
const edges = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

// The template fixes the frame shape. Store the same relative offsets used
// by object-position so the crop survives a change in display size.
function bounds(focus: FocalPosition, ratio: number) {
  const width = Math.min(1, ratio) / (focus.zoom ?? 1);
  const height = Math.min(1, 1 / ratio) / (focus.zoom ?? 1);
  return {
    width,
    height,
    left: (1 - width) * focus.x,
    top: (1 - height) * focus.y,
  };
}

export function dragCrop(
  start: FocalPosition,
  ratio: number,
  edge: string,
  dx: number,
  dy: number,
): FocalPosition {
  const box = bounds(start, ratio);
  const dw = (edge.includes("w") ? -dx : dx) / box.width;
  const dh = (edge.includes("n") ? -dy : dy) / box.height;
  const delta =
    edge.length === 2
      ? Math.abs(dw) > Math.abs(dh)
        ? dw
        : dh
      : edge === "e" || edge === "w"
        ? dw
        : dh;
  const zoom = edge
    ? Math.max(1, Math.min(2.5, (start.zoom ?? 1) / Math.max(0.01, 1 + delta)))
    : (start.zoom ?? 1);
  const next = bounds({ ...start, zoom }, ratio);
  const anchor = (a: string, b: string) =>
    edge.includes(a) ? 1 : edge.includes(b) ? 0 : 0.5;
  const left =
    box.left + (edge ? (box.width - next.width) * anchor("w", "e") : dx);
  const top =
    box.top + (edge ? (box.height - next.height) * anchor("n", "s") : dy);
  return {
    x: next.width === 1 ? 0.5 : clamp(left / (1 - next.width)),
    y: next.height === 1 ? 0.5 : clamp(top / (1 - next.height)),
    zoom,
  };
}

function frameAspect(src: string) {
  // The editor owns the same-origin live preview, including nested stationery.
  function find(doc: Document): number | undefined {
    for (const img of doc.images) {
      if (
        img.src === src &&
        img.clientWidth &&
        img.clientHeight &&
        getComputedStyle(img).objectFit === "cover"
      )
        return img.clientWidth / img.clientHeight;
    }
    for (const frame of doc.querySelectorAll("iframe")) {
      const ratio = frame.contentDocument && find(frame.contentDocument);
      if (ratio) return ratio;
    }
  }
  const preview = document.querySelector<HTMLIFrameElement>(
    ".studio-live iframe",
  )?.contentDocument;
  return (preview && find(preview)) || 5 / 6;
}

export function PhotoControls({
  value = { x: 0.5, y: 0.5 },
  onChange,
  disabled,
  src,
}: {
  value?: FocalPosition;
  onChange: (next: FocalPosition) => void;
  disabled?: boolean;
  src: string;
}) {
  const hint = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<FocalPosition>();
  const [ratio, setRatio] = useState(1);
  const drag = useRef<{
    id: number;
    edge: string;
    x: number;
    y: number;
    start: FocalPosition;
  } | null>(null);
  const box = bounds(draft ?? value, ratio);
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    if (width && height)
      setDraft(
        dragCrop(
          d.start,
          ratio,
          d.edge,
          (event.clientX - d.x) / width,
          (event.clientY - d.y) / height,
        ),
      );
  }
  function close() {
    const el = dialog.current!;
    if (el.close) el.close();
    else el.removeAttribute("open");
    drag.current = null;
    setDraft(undefined);
  }
  return (
    <div className="studio-crop" data-photo-src={src}>
      <button
        type="button"
        className="crop-action"
        data-zoom={value.zoom ?? 1}
        disabled={disabled}
        onClick={() => {
          setDraft(value);
          const el = dialog.current!;
          if (el.showModal) el.showModal();
          else el.setAttribute("open", "");
        }}
      >
        Crop
      </button>
      <dialog
        ref={dialog}
        className="crop-dialog"
        aria-label="Crop photo"
        onCancel={close}
      >
        {draft && (
          <>
            <div
              className="crop-stage"
              tabIndex={0}
              role="group"
              aria-label="Crop area"
              aria-describedby={hint}
              onPointerDown={(e) => {
                if (!e.isPrimary || e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  id: e.pointerId,
                  start: draft,
                  x: e.clientX,
                  y: e.clientY,
                  edge: (e.target as HTMLElement).dataset.edge ?? "",
                };
              }}
              onPointerMove={move}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 0.25 : 0.05;
                const { x, y, zoom = 1 } = draft;
                const keys: Record<string, Partial<FocalPosition>> = {
                  ArrowLeft: { x: clamp(x - step) },
                  ArrowRight: { x: clamp(x + step) },
                  ArrowUp: { y: clamp(y - step) },
                  ArrowDown: { y: clamp(y + step) },
                  "+": { zoom: Math.min(2.5, zoom + step) },
                  "-": { zoom: Math.max(1, zoom - step) },
                };
                if (Object.hasOwn(keys, e.key)) {
                  e.preventDefault();
                  setDraft({ ...draft, ...keys[e.key] });
                }
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Crop the local or private original, without an optimizer. */}
              <img
                src={src}
                alt=""
                draggable={false}
                onLoad={({ currentTarget: img }) =>
                  setRatio(
                    (frameAspect(img.src) * img.naturalHeight) /
                      img.naturalWidth,
                  )
                }
              />
              <div
                className="crop-box"
                style={{
                  width: box.width * 100 + "%",
                  height: box.height * 100 + "%",
                  left: box.left * 100 + "%",
                  top: box.top * 100 + "%",
                }}
              >
                {edges.map((edge) => (
                  <span key={edge} data-edge={edge} />
                ))}
              </div>
            </div>
            <span className="sr-only" id={hint}>
              Drag to move or resize using the handles. Use arrow keys to move
              and plus or minus to resize.
            </span>
            <div className="crop-actions">
              <button type="button" className="crop-action" onClick={close}>
                Cancel
              </button>
              <button
                type="button"
                className="crop-action"
                disabled={disabled}
                onClick={() => {
                  onChange(draft);
                  close();
                }}
              >
                Apply crop
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
