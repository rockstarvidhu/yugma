import type { CreateDraftRequest } from "@/lib/drafts/contract";
import { gazetteDefaults } from "@/templates/wedding-gazette/content";
import { hoursDefaults } from "@/templates/after-hours/content";
import { skyDefaults } from "@/templates/under-the-same-sky/content";
import { issueDefaults } from "@/templates/wedding-issue/content";
import { sheetDefaults } from "@/templates/contact-sheet/content";
import { albumDefaults } from "@/templates/all-of-us/content";
import { BAPTISM_ID } from "@/templates/baptism/content";
import { noorDraftDefaults } from "@/templates/noor/content";
import {
  TEMPLE_ID,
  templeDraftDefaults,
} from "@/templates/temple-vows/content";
import { MAZHA_ID } from "@/templates/mazha/content";
import {
  NAYANAKAVYA_ID,
  entreNousDraftDefaults,
} from "@/templates/entre-nous/content";
import {
  THE_TERRACE_ID,
  terraceDraftDefaults,
} from "@/templates/the-terrace/content";

export function initialData(templateKey: string): CreateDraftRequest["data"] {
  return templateKey === "wedding-gazette"
    ? gazetteDefaults
    : templateKey === "after-hours"
      ? hoursDefaults
      : templateKey === "under-the-same-sky"
        ? skyDefaults
        : templateKey === "wedding-issue"
          ? issueDefaults
          : templateKey === "contact-sheet"
            ? sheetDefaults
            : templateKey === "all-of-us"
              ? albumDefaults
              : templateKey === BAPTISM_ID
                ? {
                    timeZone: "Asia/Kolkata",
                    baptismChild: "daughter",
                    events: [{ id: "baptism", title: "Holy Baptism" }],
                  }
                : templateKey === "noor"
                  ? noorDraftDefaults
                  : templateKey === THE_TERRACE_ID
                    ? terraceDraftDefaults
                    : templateKey === TEMPLE_ID
                      ? templeDraftDefaults
                      : templateKey === MAZHA_ID
                        ? {
                            timeZone: "Asia/Kolkata",
                            mazha: { edition: "backwaters" as const },
                          }
                        : templateKey === NAYANAKAVYA_ID
                          ? entreNousDraftDefaults
                          : {};
}
