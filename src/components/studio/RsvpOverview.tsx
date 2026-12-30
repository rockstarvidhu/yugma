import Link from "next/link";
export function RsvpOverview({ id }: { id: string }) {
  return (
    <Link
      className="yv4-button"
      href={"/studio/" + id + "/rsvp"}
      prefetch={false}
    >
      RSVP responses
    </Link>
  );
}
