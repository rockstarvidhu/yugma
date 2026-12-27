import { useSyncExternalStore } from "react";
function subscribe(callback: () => void) {
  if (!window.matchMedia) return () => {};
  const query = window.matchMedia("(max-width: 760px)");
  query.addEventListener?.("change", callback);
  return () => query.removeEventListener?.("change", callback);
}
export function useInlinePreview() {
  return useSyncExternalStore(
    subscribe,
    () => !window.matchMedia?.("(max-width: 760px)")?.matches,
    () => false,
  );
}
import { V4Icon } from "../storefront/V4Icon";

export function StudioSteps({
  items,
  current,
  choose,
  review,
}: {
  items: readonly { id: string; label: string }[];
  current: string;
  choose: (index: number) => void;
  review: () => void;
}) {
  const index = items.findIndex((item) => item.id === current);
  const next = items[index + 1];
  return (
    <div className="studio-steps">
      {index > 0 && (
        <button type="button" onClick={() => choose(index - 1)}>
          <V4Icon name="back" size={16} /> Previous
        </button>
      )}
      <button
        type="button"
        onClick={() => (next ? choose(index + 1) : review())}
      >
        {next ? "Next · " + next.label : "Review invitation"}
        <V4Icon name="arrow" size={16} />
      </button>
    </div>
  );
}
