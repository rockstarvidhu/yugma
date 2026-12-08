import { invitationAudioResponse } from "@/lib/invitation-audio-response";
import { noorReviewAudioFile } from "@/lib/noor-preview";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return invitationAudioResponse(request, noorReviewAudioFile(request.headers));
}
