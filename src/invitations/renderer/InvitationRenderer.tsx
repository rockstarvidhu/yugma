import { templateRegistry } from "@/templates/registry";
import { BackgroundMusic } from "./BackgroundMusic";
import type { InvitationTemplateProps } from "@/templates/types";

export function InvitationRenderer({
  templateId,
  invitation,
  trustedImageOrigin,
  privateDraftId,
  publishedCover,
  publishedPhotos,
  embedded,
  liveRsvpSlug,
  localSoundtrack = false,
  presentationKey,
  musicPosition,
  registry = templateRegistry,
}: InvitationTemplateProps & {
  templateId: string;
  localSoundtrack?: boolean;
  presentationKey?: number;
  registry?: typeof templateRegistry;
}) {
  const template = registry.get(templateId);
  if (!template)
    return <p role="status">This invitation template is unavailable.</p>;
  const Template = template.Component;
  const track = template.defaultSoundtrack;
  const permittedTrack =
    track &&
    invitation.music?.enabled !== false &&
    (!track.localReview || localSoundtrack)
      ? track
      : undefined;
  return (
    <>
      {permittedTrack && permittedTrack.startOn !== "open" && !embedded && (
        <BackgroundMusic key={permittedTrack.src} src={permittedTrack.src} />
      )}
      <Template
        key={presentationKey}
        invitation={invitation}
        trustedImageOrigin={trustedImageOrigin}
        privateDraftId={privateDraftId}
        publishedCover={publishedCover}
        publishedPhotos={publishedPhotos}
        embedded={embedded}
        liveRsvpSlug={liveRsvpSlug}
        gestureSoundtrack={
          permittedTrack?.startOn === "open" ? permittedTrack.src : undefined
        }
        musicPosition={musicPosition}
      />
    </>
  );
}
