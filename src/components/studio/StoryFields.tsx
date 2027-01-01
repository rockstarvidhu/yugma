import { useState } from "react";
import { splitParentLine } from "@/lib/parent-line";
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
  const [choices, setChoices] = useState<
    Partial<Record<"partnerOne" | "partnerTwo", string>>
  >({});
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
          Choose S/o or D/o and enter the parents’ names under each partner.
          Leave a name field empty to hide that line.
        </p>
        {(["partnerOne", "partnerTwo"] as const).map((k, i) => {
          const partner = couple?.[k]?.trim() || "Partner " + (i + 1);
          const line = splitParentLine(value[k]);
          const prefix = line.names ? line.prefix : (choices[k] ?? line.prefix);
          function save(label: string, names: string) {
            if (!names.trim()) {
              // Remember the selection while the line is empty, without publishing a bare prefix.
              setChoices((prev) => ({ ...prev, [k]: label }));
              onChange({ ...value, [k]: "" });
              return;
            }
            onChange({ ...value, [k]: label ? label + " " + names : names });
          }
          return (
            <fieldset key={k}>
              <legend>Family of {partner}</legend>
              <label>
                Relationship
                <select
                  aria-label={"Relationship for " + partner}
                  value={prefix}
                  onChange={(e) => save(e.target.value, line.names)}
                >
                  <option value="">Names only</option>
                  <option value="S/o" disabled={line.names.length > 156}>
                    S/o · Son of
                  </option>
                  <option value="D/o" disabled={line.names.length > 156}>
                    D/o · Daughter of
                  </option>
                </select>
              </label>
              <label>
                Parents’ names
                <input
                  type="text"
                  aria-label={"Family of " + partner}
                  autoComplete="off"
                  dir="auto"
                  maxLength={prefix ? 156 : 160}
                  placeholder={
                    i === 0 ? "e.g. Lakshmi & Rajan" : "e.g. Anitha & Joseph"
                  }
                  value={line.names}
                  onChange={(e) => save(prefix, e.target.value)}
                />
              </label>
              {line.names.length > 156 && (
                <p>Use up to 156 characters to include S/o or D/o.</p>
              )}
            </fieldset>
          );
        })}
      </div>
    </details>
  );
}
