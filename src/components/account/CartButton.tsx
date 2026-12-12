"use client";
import { useActionState } from "react";
import { changeCart } from "@/app/account/actions";

export function CartButton({
  id,
  operation = "add",
}: {
  id: string;
  operation?: "add" | "remove";
}) {
  const [message, action, pending] = useActionState(changeCart, null);
  return (
    <form action={action} className="ux-cart-control">
      <input type="hidden" name="draft" value={id} />
      <input type="hidden" name="operation" value={operation} />
      <button type="submit" className="yv4-button" disabled={pending}>
        {pending
          ? "Updating…"
          : operation === "add"
            ? "Save to cart"
            : "Remove"}
      </button>
      {message && (
        <p
          role={
            message === "Invitation added to your cart." ? "status" : "alert"
          }
        >
          {message}
        </p>
      )}
    </form>
  );
}
