import type { MouseEvent } from "react";
import type { InvitationDraft } from "@/lib/invitation-schema";
import { V4Icon } from "../storefront/V4Icon";

type Section = { id: string; label: string; icon: string };

export function PersonaliseSteps({
  sections,
  current,
  choose,
}: {
  sections: Section[];
  current: string;
  choose: (id: string) => void;
}) {
  const stages = [
    ["couple", "Details"],
    ["photos", "Photos"],
    ["rsvp", "RSVP"],
    ["music", "Music"],
    ["review", "Review"],
  ].filter(([id]) => id === "review" || sections.some((s) => s.id === id));
  const active = Math.max(
    0,
    stages.findIndex(([id]) => id === current),
  );
  return (
    <nav className="personal-steps" aria-label="Personalise invitation">
      {stages.map(([id, label], i) => (
        <button
          type="button"
          key={id}
          onClick={() => choose(id)}
          aria-current={active === i ? "step" : undefined}
          data-complete={i < active}
        >
          <span aria-hidden="true">
            {i < active ? <V4Icon name="check" size={15} /> : i + 1}
          </span>
          {label}
        </button>
      ))}
    </nav>
  );
}

export function InvitationReview({
  mainIndex = 0,
  sections,
  draft,
  when,
  choose,
  inspect,
  selected,
  baptism,
}: {
  sections: Section[];
  mainIndex?: number;
  draft: InvitationDraft;
  when: string;
  choose: (id: string) => void;
  inspect: (id: string, event: MouseEvent<HTMLButtonElement>) => void;
  selected: string;
  baptism: boolean;
}) {
  const names = [draft.couple?.partnerOne, draft.couple?.partnerTwo]
    .filter(Boolean)
    .join(" & ");
  const date = when.split("T")[0];
  const day = date
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(date + "T00:00:00Z"))
    : "";
  const count =
    (draft.gallery?.length ?? 0) +
    Number(!!draft.coverImage) +
    Number(!!draft.issueVenue) +
    Object.values(draft.scribbled?.photos ?? {}).filter(Boolean).length +
    Object.values(draft.entreNous?.photos ?? {}).filter(Boolean).length;
  const summaries: Record<string, string> = {
    couple:
      [baptism ? draft.babyName : names, day].filter(Boolean).join(" · ") ||
      "Add your details",
    content: draft.welcomeNote || "Template wording",
    celebrations:
      draft.events
        ?.map((e) => e.title)
        .filter(Boolean)
        .join(", ") || "Add a celebration",
    venue: !baptism
      ? [
          draft.events?.[mainIndex]?.venue?.name,
          draft.events?.[mainIndex]?.venue?.city,
        ]
          .filter(Boolean)
          .join(", ") || "Add venue details"
      : draft.events
          ?.map((e) => e.venue?.name)
          .filter(Boolean)
          .join(", ") || "Add venue details",
    photos: count
      ? count + " photo" + (count === 1 ? "" : "s")
      : "No photos added",
    rsvp: draft.rsvp?.enabled ? "Accepting replies" : "Replies off",
    music:
      draft.music?.enabled === false
        ? "Music off"
        : draft.music?.useUpload
          ? "Uploaded music"
          : "Template music",
  };
  const titles: Record<string, string> = {
    couple: baptism ? "Baptism details" : "Wedding details",
    content: "Invitation wording",
    venue: baptism ? "Venue" : "Wedding Venue",
    celebrations: baptism ? "Celebrations" : "Event Flow",
    photos: "Our moments",
  };
  return (
    <div className="personal-review">
      {sections.map(({ id, label, icon }) => (
        <div key={id}>
          <button
            type="button"
            id={"studio-review-" + id}
            onClick={(event) => inspect(id, event)}
            aria-pressed={selected === id}
          >
            <V4Icon name={id === "couple" ? "heart" : icon} size={22} />
            <span>
              {titles[id] ?? label}
              <small>{summaries[id]}</small>
            </span>
          </button>
          <button
            type="button"
            aria-label={"Edit " + label}
            onClick={() => choose(id)}
          >
            <V4Icon name="edit" size={14} /> Edit
          </button>
        </div>
      ))}
    </div>
  );
}
