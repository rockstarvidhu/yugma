import type { Invitation, InvitationDraft } from "@/lib/invitation-schema";
import "./story-fields.css";

type Details = NonNullable<Invitation["weddingStory"]>;

// These designs have their own story or editorial copy fields.
const existingStory = new Set([
  "scribbled-with-love",
  "nayanakavya",
  "kalyani",
  "temple-vows",
  "wedding-gazette",
  "contact-sheet",
]);
export function StoryFields({
  template,
  couple,
  value = {},
  onChange,
}: {
  template: string;
  couple: InvitationDraft["couple"];
  value?: Details;
  onChange: (value: Details) => void;
}) {
  const native = existingStory.has(template);
  return (
    <details className="studio-story-fields">
      <summary>
        {native ? "Parents and family" : "Our story and family"}{" "}
        <span>Optional</span>
      </summary>
      <div>
        {!native && (
          <label>
            Our story
            <textarea
              rows={4}
              maxLength={600}
              value={value.text ?? ""}
              onChange={(e) => onChange({ ...value, text: e.target.value })}
            />
          </label>
        )}
        <p>
          Include parents or other family members on either side. Only the names
          you enter will appear on the invitation.
        </p>
        {(["partnerOne", "partnerTwo"] as const).map((k, i) => (
          <label key={k}>
            Family of {couple?.[k]?.trim() || "Partner " + (i + 1)}
            <input
              type="text"
              autoComplete="off"
              dir="auto"
              maxLength={160}
              placeholder={
                i === 0 ? "e.g. Lakshmi & Rajan" : "e.g. Anitha & Joseph"
              }
              value={value[k] ?? ""}
              onChange={(e) => onChange({ ...value, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
    </details>
  );
}
