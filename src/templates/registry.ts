import { WeddingGazette } from "./wedding-gazette/WeddingGazette";
import { NoorInvitation } from "./noor/NoorInvitation";
import { ScribbledWithLove } from "./scribbled-with-love/ScribbledWithLove";
import { VowInVelvet } from "./vow-in-velvet/VowInVelvet";
import { TerraceInvitation } from "./the-terrace/TerraceInvitation";
import { TempleInvitation } from "./temple-vows/TempleInvitation";
import { EntreNousInvitation } from "./entre-nous/EntreNousInvitation";
import { MazhaInvitation } from "./mazha/MazhaInvitation";
import { Baptism } from "./baptism/Baptism";
import { LongWay } from "./the-long-way/LongWay";
import { AllOfUs } from "./all-of-us/AllOfUs";
import { AfterHours } from "./after-hours/AfterHours";
import { Encore } from "./encore/Encore";
import { UnderTheSameSky } from "./under-the-same-sky/UnderTheSameSky";
import { WeddingIssue } from "./wedding-issue/WeddingIssue";
import { ContactSheet } from "./contact-sheet/ContactSheet";
import type { TemplateDefinition } from "./types";
import { catalogueDefinitions } from "./catalogue";
export function createTemplateRegistry(
  definitions: readonly TemplateDefinition[],
) {
  const templates = new Map<string, TemplateDefinition>();
  for (const definition of definitions) {
    if (!definition.id.trim() || definition.id !== definition.id.trim())
      throw new Error("Template IDs must be non-empty and trimmed.");
    if (templates.has(definition.id))
      throw new Error(`Duplicate template ID: ${definition.id}`);
    templates.set(definition.id, Object.freeze({ ...definition }));
  }
  return {
    list: () => Array.from(templates.values()),
    get: (id: string) => templates.get(id),
  };
}

const components: Record<
  (typeof catalogueDefinitions)[number]["id"],
  TemplateDefinition["Component"]
> = {
  noor: NoorInvitation,
  "scribbled-with-love": ScribbledWithLove,
  "vow-in-velvet": VowInVelvet,
  "the-terrace": TerraceInvitation,
  "temple-vows": TempleInvitation,
  nayanakavya: EntreNousInvitation,
  mazha: MazhaInvitation,
  baptism: Baptism,
  "the-long-way": LongWay,
  "all-of-us": AllOfUs,
  "wedding-gazette": WeddingGazette,
  "after-hours": AfterHours,
  "under-the-same-sky": UnderTheSameSky,
  "wedding-issue": WeddingIssue,
  "contact-sheet": ContactSheet,
  kalyani: Encore,
};
export const templateRegistry = createTemplateRegistry(
  catalogueDefinitions.map((entry) => ({
    ...entry,
    Component: components[entry.id],
  })),
);
