import { useState } from "react";
import type { Invitation, InvitationDraft } from "@/lib/invitation-schema";
import "./story-fields.css";

type HouseNames = NonNullable<Invitation["mazha"]>["houseNames"];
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
  houseNames,
  onHouseNamesChange,
  onChange,
}: {
  template: string;
  couple: InvitationDraft["couple"];
  value?: Details;
  houseNames?: HouseNames;
  onHouseNamesChange?: (houses: NonNullable<HouseNames>) => void;
  onChange: (value: Details) => void;
}) {
  const inline = [
    "all-of-us",
    "the-long-way",
    "vow-in-velvet",
    "contact-sheet",
    "nayanakavya",
    "temple-vows",
    "wedding-gazette",
    "noor",
    "under-the-same-sky",
    "the-terrace",
    "kalyani",
    "mazha",
  ].includes(template);
  const showAddress = [
    "vow-in-velvet",
    "temple-vows",
    "wedding-gazette",
    "contact-sheet",
    "nayanakavya",
    "kalyani",
    "the-terrace",
  ].includes(template);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const native =
    existingStory.has(template) || (template === "the-terrace" && !value.text);
  return (
    <details
      className="studio-story-fields"
      data-address={showAddress || undefined}
    >
      <summary>
        {native ? "Parents and family" : "Our story and family"}{" "}
        <span>Optional</span>
        {showAddress && <small>S/o or D/o · House name and address</small>}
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
          {template === "all-of-us" ||
          template === "the-long-way" ||
          template === "noor" ||
          template === "under-the-same-sky" ||
          template === "mazha"
            ? "Choose S/o or D/o if you wish. Parents’ names will appear beneath each partner’s name."
            : inline
              ? "Choose S/o or D/o if you wish. Parents’ names and any address you enter will appear beneath each name for guests."
              : "Include parents or other family members on either side. Only the names you enter will appear on the invitation."}
          {onHouseNamesChange &&
            " House names appear below the parents’ names."}
        </p>
        {(["partnerOne", "partnerTwo"] as const).map((k, i) => {
          const name = couple?.[k]?.trim() || "Partner " + (i + 1);
          const raw = value[k] ?? "";
          const prefix = raw.match(/^[SD]\/o (?=\S)/)?.[0] ?? "";
          const relation = prefix.trim() || (!raw ? choices[k] : "") || "";
          const body = raw.slice(prefix.length);
          const field = {
            dir: "auto",
            autoComplete: "off",
            maxLength: relation ? 156 : 160,
            value: body,
            onChange: (
              e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
            ) => {
              const text = e.target.value.trimStart();
              setChoices((prev) => ({ ...prev, [k]: relation }));
              onChange({
                ...value,
                [k]: relation && text ? relation + " " + text : text,
              });
            },
          };
          if (inline)
            return (
              <section key={k} className="family-entry">
                <label>
                  Prefix
                  <select
                    aria-label={"Prefix for " + name}
                    value={relation}
                    onChange={(e) => {
                      const next = e.target.value;
                      setChoices((prev) => ({ ...prev, [k]: next }));
                      if (body)
                        onChange({
                          ...value,
                          [k]: next ? next + " " + body : body,
                        });
                    }}
                  >
                    <option value="">None</option>
                    <option disabled={body.length > 156}>S/o</option>
                    <option disabled={body.length > 156}>D/o</option>
                  </select>
                </label>
                <label>
                  Family of {name}
                  {showAddress ? (
                    <textarea
                      {...field}
                      rows={3}
                      placeholder={"Parents’ names\nHouse name and address"}
                    />
                  ) : (
                    <input {...field} type="text" />
                  )}
                </label>
                {onHouseNamesChange && (
                  <label className="family-house">
                    House name for {name} (optional)
                    <input
                      type="text"
                      autoComplete="off"
                      dir="auto"
                      maxLength={100}
                      value={houseNames?.[k] ?? ""}
                      onChange={(event) =>
                        onHouseNamesChange({
                          ...houseNames,
                          [k]: event.target.value,
                        })
                      }
                    />
                  </label>
                )}
              </section>
            );
          return (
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
          );
        })}
      </div>
    </details>
  );
}
