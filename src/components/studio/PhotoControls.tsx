import { useId, useRef, useState, type PointerEvent } from "react";
import type { FocalPosition } from "@/lib/invitation-schema";
import "./photo-crop.css";

const clamp = (x: number, max = 1) => Math.max(0, Math.min(max, x));
const edges = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

// A square selection uses the original height / width. Store relative offsets used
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
  const [resizing, setResizing] = useState<FocalPosition>();
  const hint = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<FocalPosition>();
  const [ratio, setRatio] = useState<number>();
  const [failed, setFailed] = useState(false);
  const drag = useRef<{
    id: number;
    edge: string;
    x: number;
    y: number;
    start: FocalPosition;
  } | null>(null);
  const box = bounds(draft ?? value, ratio ?? 1);
  // Draw the selection over the starting view as a handle moves. On release
  // fit the selected pixels to the entire square without changing the source.
  const view =
    resizing && ratio && (draft?.zoom ?? 1) > (resizing.zoom ?? 1)
      ? bounds(resizing, ratio)
      : box;
  function move(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!ratio || !d || d.id !== event.pointerId) return;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    const start = bounds(d.start, ratio);
    const direction = d.edge ? 1 : -1;
    if (width && height)
      setDraft(
        dragCrop(
          d.start,
          ratio,
          d.edge,
          (direction * start.width * (event.clientX - d.x)) / width,
          (direction * start.height * (event.clientY - d.y)) / height,
        ),
      );
  }
  function close() {
    const el = dialog.current!;
    if (el.close) el.close();
    else el.removeAttribute("open");
    drag.current = null;
    setResizing(undefined);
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
          setRatio(undefined);
          setFailed(false);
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
                if (!ratio || !e.isPrimary || e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                const edge = (e.target as HTMLElement).dataset.edge ?? "";
                if (edge) setResizing(draft);
                drag.current = {
                  id: e.pointerId,
                  start: draft,
                  x: e.clientX,
                  y: e.clientY,
                  edge,
                };
              }}
              onPointerMove={move}
              onPointerUp={(e) => {
                if (drag.current?.id === e.pointerId) {
                  move(e);
                  setResizing(undefined);
                  drag.current = null;
                }
              }}
              onLostPointerCapture={(e) => {
                if (drag.current?.id === e.pointerId) {
                  drag.current = null;
                  setResizing(undefined);
                }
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
                style={{
                  width: 100 / view.width + "%",
                  height: 100 / view.height + "%",
                  left: (-view.left * 100) / view.width + "%",
                  top: (-view.top * 100) / view.height + "%",
                  visibility: ratio ? "visible" : "hidden",
                }}
                onError={() => setFailed(true)}
                onLoad={({ currentTarget: img }) => {
                  if (img.naturalWidth && img.naturalHeight) {
                    setRatio(img.naturalHeight / img.naturalWidth);
                    if (document.activeElement === dialog.current)
                      img.parentElement?.focus({ preventScroll: true });
                  }
                }}
              />
              <div
                className="crop-box"
                hidden={!ratio || failed}
                style={{
                  width: (box.width / view.width) * 100 + "%",
                  height: (box.height / view.height) * 100 + "%",
                  left: ((box.left - view.left) / view.width) * 100 + "%",
                  top: ((box.top - view.top) / view.height) * 100 + "%",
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
            {failed && (
              <p role="alert">
                Couldn’t load this photo. Close the cropper and try again.
              </p>
            )}
            <div className="crop-actions">
              <button type="button" className="crop-action" onClick={close}>
                Cancel
              </button>
              <button
                type="button"
                className="crop-action"
                onClick={() => setDraft({ x: 0.5, y: 0.5, zoom: 1 })}
              >
                Reset
              </button>
              <button
                type="button"
                className="crop-action"
                disabled={disabled || failed}
                onClick={() => {
                  close();
                  onChange(draft);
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
