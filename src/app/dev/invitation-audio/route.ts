import { localInvitationAudioFile } from "@/lib/local-invitation-audio";
import { invitationAudioResponse } from "@/lib/invitation-audio-response";

export function GET(request: Request) {
  return invitationAudioResponse(
    request,
    localInvitationAudioFile(request.headers),
  );
}
