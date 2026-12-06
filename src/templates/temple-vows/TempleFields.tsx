import type { InvitationDraft } from "@/lib/invitation-schema";
import { StudioField } from "@/components/studio/StudioField";

export function TempleFields({
  draft,
  onChange,
  issues = {},
}: {
  draft: InvitationDraft;
  onChange: (value: NonNullable<InvitationDraft["temple"]>) => void;
  issues?: Record<string, string>;
}) {
  const details = draft.temple ?? {};
  const weddingFlows = draft.events?.filter((event) => !event.templePageId);
  return (
    <fieldset className="temple-fields">
      <legend>Couple and story</legend>
      {(
        [
          ["partnerOneBio", draft.couple?.partnerOne || "First partner"],
          ["partnerTwoBio", draft.couple?.partnerTwo || "Second partner"],
          ["story", "Our story"],
        ] as const
      ).map(([key, name]) => (
        <StudioField
          key={key}
          path={"temple." + key}
          label={key === "story" ? name : "About " + name}
          multiline
          value={details[key]}
          onChange={(value) => onChange({ ...details, [key]: value })}
          issues={issues}
        />
      ))}
      <label>
        Save the date ceremony
        <select
          value={
            weddingFlows?.some((e) => e.id === details.mainEventId)
              ? details.mainEventId
              : ""
          }
          onChange={(e) =>
            onChange({ ...details, mainEventId: e.target.value || undefined })
          }
        >
          <option value="">First ceremony in the programme</option>
          {weddingFlows?.map((e, i) => (
            <option key={e.id} value={e.id}>
              {e.title || "Ceremony " + (i + 1)}
            </option>
          ))}
        </select>
      </label>
    </fieldset>
  );
}
