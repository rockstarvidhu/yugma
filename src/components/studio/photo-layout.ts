import type { InvitationDraft } from "@/lib/invitation-schema";

export type PhotoPanel =
  "couple" | "content" | "celebrations" | "venue" | "photos" | "rsvp";
export type Placement = {
  label: string;
  panel: PhotoPanel;
  event?: number;
  dressCode?: boolean;
  extra?: boolean;
  scene?: string;
};

export function photoSection(key: string, legacyMazha = false) {
  switch (key) {
    case "under-the-same-sky":
    case "after-hours":
      return null;
    case "mazha":
      return legacyMazha ? "Photo gallery" : "Our story";
    case "the-long-way":
      return "Couple portraits";
    case "wedding-issue":
      return "Photo essay";
    case "contact-sheet":
      return "Film strip";
    case "vow-in-velvet":
      return "Photo booth";
    default:
      return "Photo gallery";
  }
}
export function namedPanel(key: string, slot: string): PhotoPanel {
  if (
    slot.startsWith("gallery") ||
    slot.startsWith("childhood") ||
    (key === "kalyani" && slot === "cover")
  )
    return "photos";
  if (slot.startsWith("story") || slot.endsWith("Portrait")) return "content";
  return "couple";
}

// Invitation order, independent of the order in which files are selected.
export function orderSections<T extends string>(
  key: string,
  sections: readonly T[],
): T[] {
  const order = [
    "couple",
    "content",
    "celebrations",
    "venue",
    "photos",
    "rsvp",
    "music",
    "settings",
  ];
  if (
    [
      "all-of-us",
      "noor",
      "mazha",
      "wedding-issue",
      "wedding-gazette",
      "baptism",
      "contact-sheet",
    ].includes(key)
  ) {
    order.splice(4, 1);
    order.splice(2, 0, "photos");
  }
  if (key === "the-long-way") {
    order.splice(4, 1);
    order.splice(3, 0, "photos");
  }
  return [...sections].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}
export function photoPlan(
  key: string,
  events: readonly string[] = [],
): Placement[] {
  const photo = (
    label: string,
    panel: PhotoPanel = "photos",
    scene?: string,
  ): Placement => ({ label, panel, scene });
  const more = (label: string, count: number) =>
    Array.from({ length: count }, (_, i) => photo(label + " " + (i + 1)));
  const extras = (label: string, count: number) =>
    more(label, count).map((p) => ({ ...p, extra: true }));
  const ceremony = (i: number): Placement => ({
    ...photo((events[i] || "Ceremony " + (i + 1)) + " photo", "celebrations"),
    event: i,
  });
  switch (key) {
    case "mazha":
      return ["First", "Middle", "Last"].map((x) => photo(x + " frame"));
    case "the-long-way":
      return [
        "Couple portrait",
        "First partner portrait",
        "Second partner portrait",
      ].map((x) => photo(x));
    case "under-the-same-sky":
      return [
        photo("Letter portrait", "content", "#letter"),
        photo("Photo beside the venue", "venue", "#place"),
      ];
    case "noor":
      return [...more("Memory", 4), photo("Venue photo", "venue", ".nr-venue")];
    case "after-hours":
      return [
        photo("Cover portrait", "couple", "#start"),
        photo("Letter photo", "content", "#invitation"),
        photo("Closing portrait", "rsvp", "#reply"),
        photo("Evening photo", "content", ".encore"),
        {
          ...photo("Dress code photo", "celebrations", "#attire"),
          dressCode: true,
        },
        ...events.map((_, i) => ceremony(i)),
      ];
    case "wedding-gazette":
      return [
        photo("Front page", "couple", "#front"),
        ...more("Story photo", 3).map((p) => ({
          ...p,
          panel: "content" as const,
          scene: "#story",
        })),
        ...more("Album photo", 3),
      ];
    case "all-of-us": {
      const plan = [
        photo("Opening portrait", "couple"),
        ...extras("Album memory", 17),
      ];
      plan[5] = photo("Venue photo", "venue", "#place");
      [14, 10, 12].forEach((slot, i) => {
        plan[slot] = photo(
          "Welcome photo " + (i + 1),
          "content",
          "#album .pair",
        );
      });
      [3, 6, 7, 8, 9].forEach((slot, i) => {
        plan[slot] = ceremony(i);
      });
      let n = 0;
      for (const p of plan) if (p.extra) p.label = "Album memory " + ++n;
      return plan;
    }
    case "contact-sheet":
      return [
        photo("Opening frame", "couple"),
        photo("First partner portrait", "content", ".intro"),
        photo("Second partner portrait", "content", ".intro"),
        ...Array.from({ length: 5 }, (_, i) => ceremony(i)),
        ...extras("Film frame", 12),
      ];
    case "wedding-issue":
      return [
        photo("Magazine cover", "couple"),
        photo("Letter portrait", "content", "#letter"),
        ...more("Essay photo", 3),
        ...Array.from({ length: 5 }, (_, i) => ceremony(i)),
        ...extras("Feature photo", 10),
      ];
    default:
      return more("Album photo", 5);
  }
}

// Show one empty continuation at a time, keeping existing uploads visible.
export function visibleSlot(
  plan: Placement[],
  i: number,
  filled: (n: number) => boolean,
) {
  if (!plan[i].extra || filled(i)) return true;
  return !plan.slice(0, i).some((p, n) => p.extra && !filled(n));
}

type Gallery = NonNullable<InvitationDraft["gallery"]>;
export function placed(gallery: Gallery = []) {
  return gallery.map((p, i) => ({ ...p, position: p.position ?? i }));
}
export function setPhoto(
  gallery: Gallery | undefined,
  position: number,
  image?: Gallery[number],
) {
  const keep = placed(gallery).filter((p) => p.position !== position);
  if (image) keep.push({ ...image, position });
  return keep.sort((a, b) => a.position - b.position);
}

// Match events by ID, including when a ceremony is removed from the middle.
export function movePhotos(
  key: string,
  before: readonly string[],
  after: readonly string[],
) {
  const old = photoPlan(key, before),
    next = photoPlan(key, after);
  return (slot: number) => {
    const event = old[slot]?.event;
    if (event !== undefined && event < before.length) {
      const index = after.indexOf(before[event]);
      return index < 0 ? -1 : next.findIndex((p) => p.event === index);
    }

    return slot;
  };
}
