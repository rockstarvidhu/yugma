"use client";
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteDraft({
  id,
  version,
  title,
}: {
  id: string;
  version: number;
  title: string;
}) {
  const router = useRouter();
  const label = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(false);
  async function remove() {
    if (pending || deleted) return;
    setPending(true);
    setError("");
    try {
      const result = await fetch("/api/drafts/" + id, {
        method: "DELETE",
        headers: { "If-Match": '"' + version + '"' },
        redirect: "error",
      });
      if (result.status !== 204) {
        setError(
          result.status === 409
            ? "This draft has changed or has an order. Refresh Studio before trying again."
            : "Couldn’t confirm deletion. Refresh Studio and try again.",
        );
        return;
      }
      dialog.current?.close();
      setDeleted(true);
      router.refresh();
    } catch {
      setError("Couldn’t confirm deletion. Refresh Studio and try again.");
    } finally {
      setPending(false);
    }
  }
  if (deleted) return <span role="status">Draft deleted</span>;
  return (
    <>
      <button
        type="button"
        className="yv4-button ux-trash"
        aria-label={"Delete draft for " + title}
        title="Delete draft"
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        className="ux-delete-dialog"
        aria-labelledby={label}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <h2 id={label}>Delete this draft?</h2>
        <p>
          This will permanently delete the draft for <strong>{title}</strong>{" "}
          and its uploaded photos. You can’t undo this.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="ux-row-actions">
          <button
            type="button"
            className="yv4-button"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Keep draft
          </button>
          <button
            type="button"
            className="yv4-button ux-trash-confirm"
            disabled={pending}
            onClick={remove}
          >
            {pending ? "Deleting…" : "Delete draft"}
          </button>
        </div>
      </dialog>
    </>
  );
}
