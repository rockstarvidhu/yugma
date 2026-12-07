import { isAbsolute, join } from "node:path";
import { invitationAudioResponse } from "@/lib/invitation-audio-response";
import { mazhaAudioRequestAllowed } from "@/lib/mazha-preview";
import { mazhaDemoSoundtrack } from "@/templates/mazha/content";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  if (!mazhaAudioRequestAllowed(request.headers))
    return invitationAudioResponse(request, undefined);

  const reviewFile = process.env.YUGMA_MAZHA_REVIEW_AUDIO;
  const file =
    reviewFile && isAbsolute(reviewFile) && reviewFile.endsWith(".m4a")
      ? reviewFile
      : join(process.cwd(), "public", mazhaDemoSoundtrack.src);
  return invitationAudioResponse(request, file);
}
