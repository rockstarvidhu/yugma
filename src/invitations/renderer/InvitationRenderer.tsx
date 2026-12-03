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
  return (
    <>
      {track &&
        track.startOn !== "open" &&
        !embedded &&
        invitation.music?.enabled !== false &&
        (!track.localReview || localSoundtrack) && (
          <BackgroundMusic key={track.src} src={track.src} />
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
      />
    </>
  );
}
