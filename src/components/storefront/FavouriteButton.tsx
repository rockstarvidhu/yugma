"use client";

import { useActionState } from "react";
import { setFavourite } from "@/app/favourites/actions";
import { V4Icon } from "./V4Icon";

export function FavouriteButton({
  templateId,
  name,
  saved,
}: {
  templateId: string;
  name: string;
  saved: boolean;
}) {
  const [message, action, pending] = useActionState(
    setFavourite.bind(null, templateId, !saved),
    null,
  );

  return (
    <form action={action} className="yv4-favourite-form">
      <button
        type="submit"
        className="yv4-favourite-button"
        disabled={pending}
        aria-label={
          saved
            ? "Remove " + name + " from favourites"
            : "Save " + name + " to favourites"
        }
        aria-pressed={saved}
      >
        <V4Icon name="heart" size={18} />
      </button>
      {message && (
        <span role="alert" className="yv4-favourite-error">
          {message}
        </span>
      )}
    </form>
  );
}
