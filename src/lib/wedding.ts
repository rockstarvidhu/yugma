import type { Invitation, InvitationDraft } from "./invitation-schema";

const india = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function indiaDay(date = new Date()) {
  return india.format(date);
}
export function dateWindow(start: string, today = indiaDay()) {
  const anniversary = new Date(start + "T00:00:00Z");
  const month = anniversary.getUTCMonth();
  anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
  if (anniversary.getUTCMonth() !== month) anniversary.setUTCDate(0);
  return {
    min: today > start ? today : start,
    max: anniversary.toISOString().slice(0, 10),
  };
}

// Match yugma_private.wedding_day, including the template's explicit main ceremony.
export function weddingIndex(key: string, data: InvitationDraft) {
  if (key === "baptism") return -1;
  const id =
    key === "noor"
      ? data.noor?.mainEventId
      : key === "mazha"
        ? data.mazha?.mainEventId
        : key === "temple-vows"
          ? data.temple?.mainEventId
          : undefined;
  let best = 5,
    selected = -1,
    earliest = Infinity;
  data.events?.forEach((e, index) => {
    if (key === "temple-vows" && e.templePageId) return;
    const general = !["temple-vows", "noor", "mazha"].includes(key);
    const rank =
      (id && e.id === id) || (general && e.primary)
        ? 0
        : !["temple-vows", "vow-in-velvet"].includes(key) &&
            (e.motif === "wedding-rings" ||
              (key === "the-terrace" && e.motif === "ceremony-arch"))
          ? 1
          : general &&
              key !== "vow-in-velvet" &&
              (e.motif === "ceremony-arch" ||
                /^(the )?wedding( ceremony)?$/i.test(e.title ?? ""))
            ? 2
            : general &&
                e.motif !== "reception" &&
                (key === "vow-in-velvet" ||
                  !/\breception\b/i.test(e.title ?? ""))
              ? 3
              : 4;
    const time = e.startsAt ? Date.parse(e.startsAt) : Infinity;
    if (rank < best || (rank === best && key === "mazha" && time < earliest)) {
      best = rank;
      selected = index;
      earliest = time;
    }
  });
  return selected;
}
// Keep the template-specific selectors compatible with previously saved invitations.
export function chooseCeremony(
  key: string,
  data: Invitation,
  id: string,
): Invitation;
export function chooseCeremony(
  key: string,
  data: InvitationDraft,
  id: string,
): InvitationDraft;
export function chooseCeremony(
  key: string,
  data: InvitationDraft,
  id: string,
): InvitationDraft {
  if (
    key === "baptism" ||
    !data.events?.some((e) => e.id === id && !e.templePageId)
  )
    return data;
  if (key === "noor")
    return { ...data, noor: { ...data.noor, mainEventId: id } };
  if (key === "mazha")
    return { ...data, mazha: { ...data.mazha, mainEventId: id } };
  if (key === "temple-vows")
    return { ...data, temple: { ...data.temple, mainEventId: id } };
  return {
    ...data,
    events: data.events.map((e) => ({
      ...e,
      primary: e.id === id ? true : undefined,
    })),
  };
}

export function primaryCeremony(key: string, data: Invitation) {
  return data.events[weddingIndex(key, data)];
}

export function weddingIssue(
  key: string,
  data: InvitationDraft,
  start: string,
  previous?: InvitationDraft,
  today = indiaDay(),
) {
  const index = weddingIndex(key, data);
  if (key === "baptism") return;
  const value = data.events?.[index]?.startsAt;
  const old = previous?.events?.[weddingIndex(key, previous)]?.startsAt;
  const day = value && indiaDay(new Date(value));
  const original = old && indiaDay(new Date(old));
  const { min, max } = dateWindow(start, today);
  if (!day && !original && !data.events?.some((e) => e.startsAt)) return;
  if (
    day &&
    (day === original ||
      ((!original || original >= today) && day >= min && day <= max))
  )
    return;
  if (
    !day &&
    original &&
    original >= today &&
    !data.events?.some((e) => e.startsAt)
  )
    return;
  return {
    path: "events." + Math.max(0, index) + ".startsAt",
    message:
      original && original < today
        ? "A past wedding date cannot be changed."
        : "Choose the wedding date from " +
          min +
          " through " +
          max +
          " (India time).",
  };
}
export const retentionMessage =
  "Editing closes four days after your wedding. At midnight India time on the three-month anniversary, your link expires and we delete your invitation, photos and RSVPs. Shorter months use their last day.";
