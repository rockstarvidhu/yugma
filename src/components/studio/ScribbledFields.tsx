import { StudioField } from "./StudioField";
import type { InvitationDraft } from "@/lib/invitation-schema";

type Details = NonNullable<InvitationDraft["scribbled"]>;
const editorialFields = [
  ["annotation", "Opening annotation"],
  ["announcement", "Wedding announcement"],
  ["city", "Wedding city"],
  ["storyHeading", "Story heading"],
  ["storyEnding", "Second story note"],
  ["memoriesNote", "Gallery note"],
] as const;

export function ScribbledFields({
  kalyani = false,
  details,
  change,
  issues,
}: {
  kalyani?: boolean;
  details?: Details;
  change: (patch: Partial<Details>) => void;
  issues: Record<string, string>;
}) {
  return (
    <>
      {!kalyani && (
        <label className="studio-field">
          Cover style
          <select
            value={details?.heroMode ?? "illustration"}
            onChange={(e) =>
              change({
                heroMode: e.target.value === "photo" ? "photo" : "illustration",
              })
            }
          >
            <option value="illustration">Illustrated couple</option>
            <option value="photo">My cover photo</option>
          </select>
        </label>
      )}
      {editorialFields.map(([key, label]) => (
        <StudioField
          key={key}
          path={`scribbled.${key}`}
          label={label}
          value={details?.[key]}
          onChange={(value) => change({ [key]: value })}
          issues={issues}
          multiline={key === "storyEnding"}
        />
      ))}
    </>
  );
}
