import { useId } from "react";
import {
  terraceBodyFonts,
  terraceDisplayFonts,
  type TerraceDetails,
} from "@/lib/invitation-schema";
import { defaultAttire } from "./content";

const displayLabels = {
  cormorant: "Cormorant Garamond",
  georgia: "Georgia",
  modern: "Modern sans serif",
};
const bodyLabels = { sans: "Inter", serif: "Georgia" };

type TerraceFieldProps = {
  details?: TerraceDetails;
  onChange: (details: TerraceDetails) => void;
};
export function TerraceFields({ details, onChange }: TerraceFieldProps) {
  return (
    <div className="terrace-controls">
      <fieldset className="terrace-fields">
        <legend>Typography</legend>
        <label className="studio-field">
          Heading and date font
          <select
            value={details?.displayFont ?? "cormorant"}
            onChange={(event) => {
              const displayFont = terraceDisplayFonts.find(
                (font) => font === event.target.value,
              );
              onChange({ ...details, displayFont });
            }}
          >
            {terraceDisplayFonts.map((font) => (
              <option key={font} value={font}>
                {displayLabels[font]}
              </option>
            ))}
          </select>
        </label>
        <label className="studio-field">
          Body font
          <select
            value={details?.bodyFont ?? "sans"}
            onChange={(event) => {
              const bodyFont = terraceBodyFonts.find(
                (font) => font === event.target.value,
              );
              onChange({ ...details, bodyFont });
            }}
          >
            {terraceBodyFonts.map((font) => (
              <option key={font} value={font}>
                {bodyLabels[font]}
              </option>
            ))}
          </select>
        </label>
      </fieldset>
      <fieldset className="terrace-fields">
        <legend>Our Story</legend>
        <label className="studio-field terrace-span">
          Your story
          <textarea
            rows={6}
            maxLength={2400}
            value={details?.story ?? ""}
            onChange={(event) =>
              onChange({ ...details, story: event.target.value })
            }
          />
        </label>
      </fieldset>
    </div>
  );
}

export function TerraceAttire({ details, onChange }: TerraceFieldProps) {
  const id = useId();
  const attire = details?.attire ?? defaultAttire;
  const palette = attire.palette ?? defaultAttire.palette;

  function changeSwatch(
    index: number,
    patch: Partial<(typeof palette)[number]>,
  ) {
    onChange({
      ...details,
      attire: {
        ...attire,
        palette: palette.map((swatch, position) =>
          position === index ? { ...swatch, ...patch } : swatch,
        ),
      },
    });
  }

  return (
    <fieldset className="terrace-fields terrace-attire-fields">
      <legend className="sr-only">Dress to Celebrate</legend>
      <div className="terrace-span terrace-toggle">
        <input
          id={id}
          type="checkbox"
          checked={attire.enabled}
          onChange={(event) =>
            onChange({
              ...details,
              attire: { ...attire, enabled: event.target.checked },
            })
          }
        />
        <label htmlFor={id}>Show Dress to Celebrate</label>
      </div>
      {attire.enabled && (
        <>
          <label className="studio-field terrace-span">
            Attire guidance
            <textarea
              rows={3}
              maxLength={500}
              value={attire.note ?? ""}
              onChange={(event) =>
                onChange({
                  ...details,
                  attire: { ...attire, note: event.target.value },
                })
              }
            />
          </label>
          <div className="terrace-color-fields terrace-span">
            {palette.map((swatch, index) => (
              <div key={index} className="terrace-color-field">
                <label className="studio-field">
                  Color {index + 1}
                  <input
                    type="color"
                    value={swatch.color}
                    onChange={(event) =>
                      changeSwatch(index, { color: event.target.value })
                    }
                  />
                </label>
                <label className="studio-field">
                  Swatch {index + 1} name
                  <input
                    maxLength={40}
                    value={swatch.name ?? ""}
                    onChange={(event) =>
                      changeSwatch(index, { name: event.target.value })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
        </>
      )}
    </fieldset>
  );
}
