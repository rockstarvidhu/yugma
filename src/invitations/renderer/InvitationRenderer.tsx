import { Afterglow } from "@/templates/afterglow/Afterglow";
import { isRetiredTemplate } from "@/lib/template-lifecycle";
import { templateRegistry } from "@/templates/registry";
import { BackgroundMusic } from "./BackgroundMusic";
import type { RenderableInvitation } from "@/lib/invitation-schema";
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
  localSoundtrack = false,
  presentationKey,
  musicPosition,
  registry = templateRegistry,
  existingInvitation = false,
}: Omit<InvitationTemplateProps, "invitation"> & {
  invitation: RenderableInvitation;
  templateId: string;
  localSoundtrack?: boolean;
  presentationKey?: number;
  registry?: typeof templateRegistry;
  existingInvitation?: boolean;
}) {
  const template = registry.get(templateId);
  const unavailable = (
    <p role="status">This invitation template is unavailable.</p>
  );
  if (template?.format === "housewarming") {
    if ("couple" in invitation) return unavailable;
    const Template = template.Component;
    return (
      <Template
        key={presentationKey}
        invitation={invitation}
        privateDraftId={privateDraftId}
        publishedCover={publishedCover}
        embedded={embedded}
        liveRsvpSlug={liveRsvpSlug}
      />
    );
  }
  const Template =
    template?.Component ??
    (existingInvitation && isRetiredTemplate(templateId)
      ? Afterglow
      : undefined);
  if (!Template || !("couple" in invitation)) return unavailable;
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
        gestureSoundtrack={
          permittedTrack?.startOn ? permittedTrack.src : undefined
        }
        musicPosition={musicPosition}
      />
    </>
  );
}
