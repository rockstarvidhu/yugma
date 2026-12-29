import { invitationSchema } from "@/lib/invitation-schema";

// Use the same validation for checkout and order creation. Never echo draft values.
export function checkoutIssues(data: unknown) {
  const parsed = invitationSchema.safeParse(data);
  if (parsed.success) return [];
  return parsed.error.issues.map(({ path }) => {
    const [root, index, field, detail] = path;
    if (root === "couple") {
      const second = index === "partnerTwo";
      return {
        section: "couple",
        field: second ? "couple-partnerTwo" : "couple-partnerOne",
        message: index
          ? "Enter Partner " + (second ? 2 : 1) + "’s name."
          : "Enter both partners’ names.",
      };
    }
    if (root === "timeZone")
      return {
        section: "settings",
        field: "timeZone",
        message: "Set the wedding timezone in Settings.",
      };
    if (root === "events") {
      const section = field === "venue" ? "venue" : "celebrations";
      if (typeof index !== "number")
        return {
          section,
          message: "Add at least one ceremony in Celebrations.",
        };
      const prefix = "Ceremony " + (index + 1) + ": ";
      const id = "events-" + index + "-";
      if (field === "venue") {
        const address = detail === "address";
        return {
          section,
          field: id + (address ? "venue-address" : "venue-name"),
          message:
            prefix +
            (!detail
              ? "enter the venue name and address."
              : address
                ? "enter the venue address."
                : "enter the venue name."),
        };
      }
      if (field === "title")
        return {
          section,
          field: id + "title",
          message: prefix + "enter a name.",
        };
      if (field === "startsAt")
        return {
          section,
          field: id + "startsAt",
          message: prefix + "enter the start date and time.",
        };
      return {
        section,
        message: prefix + "review the details in Celebrations.",
      };
    }
    return {
      section: "couple",
      message: "Review the invitation details in Studio.",
    };
  });
}
