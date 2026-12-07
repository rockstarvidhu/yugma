import type { InvitationDraft } from "@/lib/invitation-schema";
import { StudioField } from "@/components/studio/StudioField";
export function NoorFields({
  draft,
  issues,
  onChange,
}: {
  draft: InvitationDraft;
  issues: Record<string, string>;
  onChange: (value: NonNullable<InvitationDraft["noor"]>) => void;
}) {
  const settings = draft.noor ?? {};
  return (
    <>
      {(
        [
          ["partnerOneArabic", "First partner’s Arabic name"],
          ["partnerTwoArabic", "Second partner’s Arabic name"],
          ["bismillah", "Opening invocation"],
          ["formal", "Formal invitation in Arabic"],
          ["verse", "Arabic verse"],
          ["translation", "Verse translation"],
          ["citation", "Verse citation"],
          ["blessing", "Farewell blessing in Arabic"],
          ["blessingEnglish", "Blessing translation"],
          ["gratitude", "Closing Arabic phrase"],
        ] as const
      ).map(([key, label]) => (
        <StudioField
          key={key}
          path={`noor.${key}`}
          label={label}
          value={settings[key]}
          issues={issues}
          onChange={(value) => onChange({ ...settings, [key]: value })}
        />
      ))}
      {(
        [
          ["showVerse", "Include verse"],
          ["showBlessing", "Include farewell blessing"],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={settings[key] !== false}
            onChange={(e) =>
              onChange({ ...settings, [key]: e.currentTarget.checked })
            }
          />{" "}
          {label}
        </label>
      ))}
      <label className="studio-field">
        Wedding date and countdown ceremony
        <select
          value={settings.mainEventId ?? ""}
          onChange={(e) =>
            onChange({ ...settings, mainEventId: e.target.value || undefined })
          }
        >
          <option value="">Use the wedding ceremony or first event</option>
          {draft.events?.map((event, i) => (
            <option key={event.id} value={event.id}>
              {event.title || `Ceremony ${i + 1}`}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
