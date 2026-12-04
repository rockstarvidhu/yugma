import { join } from "node:path";
import { invitationAudioResponse } from "@/lib/invitation-audio-response";
import { mazhaAudioRequestAllowed } from "@/lib/mazha-preview";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const file = mazhaAudioRequestAllowed(request.headers)
    ? join(process.cwd(), "assets/mazha/monsoon-study.m4a")
    : undefined;
  return invitationAudioResponse(request, file);
}
