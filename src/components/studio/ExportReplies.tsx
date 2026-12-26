"use client";
import { useState } from "react";
export function ExportReplies({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    if (busy) return;
    setError(false);
    setBusy(true);
    try {
      const result = await fetch("/studio/" + id + "/rsvp/export", {
        cache: "no-store",
        redirect: "error",
      });
      if (
        !result.ok ||
        result.headers.get("content-type")?.split(";")[0] !== "text/csv"
      )
        throw new Error();
      const file = await result.blob();
      if (!file.size) throw new Error();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.download = "YUGMA-RSVP-" + id.slice(0, 8) + ".csv";
      link.href = url;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="yv4-button yv4-button--solid"
        onClick={download}
        disabled={busy}
      >
        <svg
          aria-hidden="true"
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
        </svg>
        {busy ? "Preparing…" : "Export CSV"}
      </button>
      {error && (
        <p role="alert">Download failed. Refresh the page and try again.</p>
      )}
    </>
  );
}
