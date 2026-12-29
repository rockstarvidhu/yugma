// @vitest-environment jsdom
import { expect, it } from "vitest";
import { z } from "../src/lib/browser-schema";
import { rsvpSubmissionSchema } from "../src/lib/rsvp/contract";
import { reportPolicy } from "../src/lib/document-policy";

it("keeps client validation active without dynamic code generation", () => {
  expect(z.config().jitless).toBe(true);
  const reply = {
    name: "Guest",
    requestId: "12345678-1234-4134-8214-123456789abc",
    attendance: { status: "attending", guests: 2 },
  };
  expect(rsvpSubmissionSchema.safeParse(reply).success).toBe(true);
  expect(
    rsvpSubmissionSchema.safeParse({
      ...reply,
      attendance: { status: "attending", guests: -1 },
    }).success,
  ).toBe(false);
});

it("keeps checkout and analytics origins out of ordinary template frames", () => {
  const frame = reportPolicy("frame");
  expect(frame.key).toBe("Content-Security-Policy-Report-Only");
  expect(frame.value).not.toMatch(
    /razorpay|googletagmanager|google-analytics|unsafe-eval/,
  );
  expect(frame.value).toContain("media-src 'self' blob: data:");
});
