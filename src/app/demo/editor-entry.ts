import { requireStudioUser } from "@/lib/auth/server";

// A public demo can be embedded in a phone or laptop. Its edit actions
// should open Studio in the outer page. Bookmarked sample editors also
// require a session, without requiring one just to view the invitation.
export async function demoEditorProps(template: string, personalize: unknown) {
  const editHref = "/create/" + template;
  if (personalize !== "1") return { startEditing: false, editHref };
  await requireStudioUser(editHref);
  return { startEditing: true };
}
