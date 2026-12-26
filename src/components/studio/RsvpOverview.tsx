import Link from "next/link";
export function RsvpOverview({
  totals,
  enabled,
  id,
}: {
  totals: { replies: number; guests: number; declined: number } | null;
  enabled: boolean;
  id: string;
}) {
  const yes = totals ? totals.replies - totals.declined : 0;
  return (
    <Link
      className="rsvp-overview"
      href={"/studio/" + id + "/rsvp"}
      prefetch={false}
    >
      <span className="reply-title">
        RSVP responses <span aria-hidden="true">↗</span>
      </span>
      {totals ? (
        <>
          <strong>
            {totals.guests} {totals.guests === 1 ? "guest" : "guests"} attending
          </strong>
          <span className="reply-meter" aria-hidden="true">
            <span
              style={{
                width:
                  (totals.replies ? (100 * yes) / totals.replies : 0) + "%",
              }}
            />
          </span>
          <span>
            {totals.replies
              ? yes +
                (yes === 1 ? " acceptance · " : " acceptances · ") +
                totals.declined +
                " declined"
              : "No replies yet"}
            {!enabled ? " · Replies closed" : ""}
          </span>
        </>
      ) : (
        <span>Open guest list to retry</span>
      )}
    </Link>
  );
}
