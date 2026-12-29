import { z } from "@/lib/browser-schema";

export const rsvpSubmissionSchema = z
  .strictObject({
    requestId: z.uuid(),
    name: z.string().trim().min(1).max(100),
    attendance: z.discriminatedUnion("status", [
      z.strictObject({
        status: z.literal("attending"),
        guests: z.number().int().min(1).max(4),
      }),
      z.strictObject({ status: z.literal("declining") }),
    ]),
    message: z.string().trim().max(300).optional(),
  })
  .refine(({ name, message }) =>
    [name, message ?? ""].every(
      (value) => value.isWellFormed() && !value.includes("\0"),
    ),
  );
export type RsvpSubmission = z.infer<typeof rsvpSubmissionSchema>;
export const rsvpPath = (slug: string) => "/api/invitations/" + slug + "/rsvp";
