import { shareSlugSchema } from "@/lib/publish/contract";
import { parseJson, readJsonBodyBytes } from "@/lib/http-json";
import { rsvpSubmissionSchema } from "@/lib/rsvp/contract";
import { rsvpOrigin, stagingRsvpEnabled, submitRsvp } from "@/lib/rsvp/store";

const headers = { "Cache-Control": "private, no-store" };
const reply = (status: number, message: string) =>
  Response.json({ message }, { status, headers });
const limit = 4096;
export async function POST(
  request: Request,
  context: RouteContext<"/api/invitations/[slug]/rsvp">,
) {
  const { slug } = await context.params;
  if (!stagingRsvpEnabled() || !shareSlugSchema.safeParse(slug).success)
    return reply(404, "RSVP is unavailable.");
  const origin = rsvpOrigin();
  if (!origin || request.headers.get("origin") !== origin)
    return reply(403, "Open the invitation to submit your reply.");
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim() !==
    "application/json"
  )
    return reply(415, "Use a JSON response.");
  if (Number(request.headers.get("content-length")) > limit)
    return reply(413, "Your response is too large.");
  const bytes = await readJsonBodyBytes(request, limit);
  if (!bytes) return reply(413, "Your response is unavailable or too large.");
  const value = parseJson(bytes);
  if (value === null) return reply(400, "The response could not be read.");
  const parsed = rsvpSubmissionSchema.safeParse(value);
  if (!parsed.success)
    return reply(422, "Check your name, attendance and guest count.");
  try {
    switch (await submitRsvp(slug, parsed.data)) {
      case "duplicate":
      case "saved":
        return reply(200, "Your response has been shared with the hosts.");
      case "closed":
        return reply(404, "RSVP is unavailable.");
      case "conflict":
        return reply(
          409,
          "This response has already been used. Reopen the invitation and try again.",
        );
      case "limited":
        return reply(429, "RSVP is busy. Try again later.");
    }
  } catch {
    return reply(503, "RSVP is temporarily unavailable. Try again.");
  }
}
