"use client";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { setFavourite } from "@/app/favourites/actions";
import { V4Icon } from "@/components/storefront/V4Icon";

export function FavouriteButton({
  templateKey,
  name,
  saved,
  returnTo,
}: {
  templateKey: string;
  name: string;
  saved?: boolean;
  returnTo: string;
}) {
  const [pending, startTransition] = useTransition();
  const [pressed, setPressed] = useOptimistic(saved);
  const [error, setError] = useState("");
  if (saved === undefined)
    return (
      <Link
        className="ux-favourite"
        aria-label={`Sign in to save ${name}`}
        href={`/sign-in?next=${encodeURIComponent(returnTo)}`}
        prefetch={false}
      >
        <V4Icon name="heart" size={17} />
      </Link>
    );
  return (
    <>
      <button
        className="ux-favourite"
        type="button"
        aria-label={
          pressed
            ? `Remove ${name} from favourites`
            : `Save ${name} to favourites`
        }
        aria-pressed={pressed}
        aria-disabled={pending}
        onClick={() => {
          if (pending) return;
          setError("");
          startTransition(async () => {
            setPressed(!saved);
            const problem = await setFavourite(templateKey, !saved);
            if (problem) setError(problem);
          });
        }}
      >
        <V4Icon name="heart" size={17} />
      </button>
      {error && (
        <p className="ux-favourite-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
