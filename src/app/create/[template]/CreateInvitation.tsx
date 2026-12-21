"use client";

import { gazetteDefaults } from "@/templates/wedding-gazette/content";
import { hoursDefaults } from "@/templates/after-hours/content";
import { skyDefaults } from "@/templates/under-the-same-sky/content";
import { issueDefaults } from "@/templates/wedding-issue/content";
import { sheetDefaults } from "@/templates/contact-sheet/content";
import { albumDefaults } from "@/templates/all-of-us/content";
import { BAPTISM_ID } from "@/templates/baptism/content";
import { noorDraftDefaults } from "@/templates/noor/content";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import {
  TEMPLE_ID,
  templeDraftDefaults,
} from "@/templates/temple-vows/content";
import { MAZHA_ID } from "@/templates/mazha/content";
import {
  NAYANAKAVYA_ID,
  entreNousDraftDefaults,
} from "@/templates/entre-nous/content";
import { createStudioDraft } from "@/lib/studio/draft-client";
import {
  THE_TERRACE_ID,
  terraceDraftDefaults,
} from "@/templates/the-terrace/content";

export function CreateInvitation({ templateKey }: { templateKey: string }) {
  const router = useRouter();
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<number>();
  const signIn = `/sign-in?next=${encodeURIComponent(`/create/${templateKey}`)}`;

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    setError(undefined);
    const result = await createStudioDraft(
      templateKey,
      templateKey === "wedding-gazette"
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
                              : undefined,
    );
    if ("draft" in result && result.draft.templateKey === templateKey) {
      router.replace(`/studio/${result.draft.id}`);
      return;
    }
    setError("status" in result ? result.status : 0);
    setPending(false);
    locked.current = false;
  }

  return (
    <form className="studio-panel" onSubmit={create}>
      <p>
        Start a private draft. You can add details and preview the design in
        Studio.
      </p>
      {error !== undefined && (
        <p className="studio-error" role="alert">
          {error === 401 ? (
            <>
              Your session has ended.{" "}
              <Link href={signIn} className="studio-link">
                Sign in again
              </Link>{" "}
              to create a draft.
            </>
          ) : error === 422 ? (
            "This design is currently unavailable for private drafts."
          ) : (
            <>
              We couldn’t confirm creation.{" "}
              <Link href="/studio" className="studio-link">
                Check your drafts
              </Link>{" "}
              before trying again.
            </>
          )}
        </p>
      )}
      <div>
        <Button
          type="submit"
          disabled={pending || error === 401 || error === 422}
        >
          {pending ? "Creating draft…" : "Create private draft"}
        </Button>
      </div>
    </form>
  );
}
