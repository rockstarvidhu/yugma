import { useId } from "react";
import type { FocalPosition } from "@/lib/invitation-schema";

export function PhotoControls({
  value = { x: 0.5, y: 0.5 },
  onChange,
  disabled,
  prefix,
  src,
}: {
  value?: FocalPosition;
  onChange: (next: FocalPosition) => void;
  disabled?: boolean;
  prefix?: string;
  src?: string;
}) {
  const id = useId();
  return (
    <div className="studio-grid studio-crop" data-photo-src={src}>
      {(["x", "y", "zoom"] as const).map((axis) => {
        const zoom = axis === "zoom";
        const percent = Math.round((value[axis] ?? 1) * 100);
        const name = zoom
          ? "Zoom"
          : axis === "x"
            ? "Horizontal crop position"
            : "Vertical crop position";
        const inputId = (prefix ?? id) + "-" + axis;
        return (
          <div className="studio-field" key={axis}>
            <div className="crop-label">
              <label htmlFor={inputId}>{name}</label>
              <span aria-hidden="true">{percent}%</span>
            </div>
            <input
              id={inputId}
              type="range"
              min={zoom ? 100 : 0}
              max={zoom ? 250 : 100}
              disabled={disabled}
              value={percent}
              aria-valuetext={percent + "%"}
              onChange={(e) =>
                onChange({
                  ...value,
                  [axis]: e.currentTarget.valueAsNumber / 100,
                })
              }
            />
          </div>
        );
      })}
    </div>
  );
}
