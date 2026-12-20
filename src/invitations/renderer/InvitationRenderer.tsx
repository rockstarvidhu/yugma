import { Afterglow } from "@/templates/afterglow/Afterglow";
import { isRetiredTemplate } from "@/lib/template-lifecycle";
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
  publishedGallery,
  embedded,
  liveRsvpSlug,
  productionRsvp,
  localSoundtrack = false,
  presentationKey,
  musicPosition,
  registry = templateRegistry,
  existingInvitation = false,
}: InvitationTemplateProps & {
  templateId: string;
  localSoundtrack?: boolean;
  presentationKey?: number;
  registry?: typeof templateRegistry;
  existingInvitation?: boolean;
}) {
  const template = registry.get(templateId);
  const Template =
    template?.Component ??
    (existingInvitation && isRetiredTemplate(templateId)
      ? Afterglow
      : undefined);
  if (!Template)
    return <p role="status">This invitation template is unavailable.</p>;
  const track = template?.defaultSoundtrack;
  const permittedTrack =
    track &&
    invitation.music?.enabled !== false &&
    (!track.localReview || localSoundtrack)
      ? track
      : undefined;
  return (
    <>
      {permittedTrack && !permittedTrack.startOn && !embedded && (
        <BackgroundMusic key={permittedTrack.src} src={permittedTrack.src} />
      )}
      <Template
        key={presentationKey}
        invitation={invitation}
        trustedImageOrigin={trustedImageOrigin}
        privateDraftId={privateDraftId}
        publishedCover={publishedCover}
        publishedPhotos={publishedPhotos}
        publishedGallery={publishedGallery}
        embedded={embedded}
        liveRsvpSlug={liveRsvpSlug}
        productionRsvp={productionRsvp}
        gestureSoundtrack={
          permittedTrack?.startOn ? permittedTrack.src : undefined
        }
        musicPosition={musicPosition}
      />
    </>
  );
}
