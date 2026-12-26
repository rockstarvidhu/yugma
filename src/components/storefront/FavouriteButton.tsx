"use client";
import Link from "next/link";
import { useState } from "react";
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
  const [pending, setPending] = useState(false);
  const [pressed, setPressed] = useState(saved);
  const [source, setSource] = useState({ templateKey, saved });
  if (source.templateKey !== templateKey || source.saved !== saved) {
    setSource({ templateKey, saved });
    setPressed(saved);
  }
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
        aria-busy={pending}
        onClick={async () => {
          if (pending) return;
          const next = !pressed;
          setError("");
          setPending(true);
          setPressed(next);
          try {
            const message = await setFavourite(templateKey, next);
            if (message) {
              setPressed(!next);
              setError(message);
            }
          } catch {
            setPressed(!next);
            setError("Couldn’t update your favourites. Try again.");
          } finally {
            setPending(false);
          }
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
