"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/Button";
import { StudioFrame } from "@/components/studio/StudioFrame";
import { createStudioDraft } from "@/lib/studio/draft-client";
import { initialData } from "../initial-data";
export function CreateInvitation({
  templateKey,
  name = "Create an invitation",
  initialError,
}: {
  templateKey: string;
  name?: string;
  initialError?: number;
}) {
  const router = useRouter();
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<number | undefined>(initialError);
  const signIn = `/sign-in?next=${encodeURIComponent(`/create/${templateKey}`)}`;

  const create = useCallback(async () => {
    if (locked.current) return;
    locked.current = true;
    setPending(true);

    const result = await createStudioDraft(
      templateKey,
      initialData(templateKey),
    ).catch(() => ({ status: 0 }));
    if ("draft" in result && result.draft.templateKey === templateKey) {
      router.replace(`/studio/${result.draft.id}`);
      return;
    }
    setError("status" in result ? result.status : 0);
    setPending(false);
    locked.current = false;
  }, [router, templateKey]);
  const started = useRef(false);
  useEffect(() => {
    if (started.current || initialError !== undefined) return;
    started.current = true;
    void create();
  }, [create, initialError]);
  if (error === undefined) return null;
  return (
    <StudioFrame title={name}>
      <div className="studio-panel">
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
          {error !== 401 && error !== 422 && (
            <Button
              disabled={pending}
              type="button"
              onClick={() => void create()}
            >
              Try again
            </Button>
          )}
        </div>
      </div>
    </StudioFrame>
  );
}
