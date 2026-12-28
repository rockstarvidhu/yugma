import { sharedRsvpDesigns } from "@/lib/rsvp/designs";
import { MazhaRsvp } from "@/templates/mazha/MazhaRsvp";
import "./shared-rsvp.css";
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
  guestSlug,
  liveRsvpSlug,
  productionRsvp,
  localSoundtrack = false,
  presentationKey,
  musicPosition,
  registry = templateRegistry,
  existingInvitation = false,
}: InvitationTemplateProps & {
  guestSlug?: string;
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
  const custom =
    !embedded && invitation.music?.enabled && invitation.music.useUpload;
  const soundtrack: InvitationTemplateProps["gestureSoundtrack"] =
    custom && privateDraftId && invitation.music?.uploadId
      ? `/api/drafts/${privateDraftId}/music/${invitation.music.uploadId}`
      : custom && guestSlug
        ? `/i/${guestSlug}/music`
        : permittedTrack?.startOn
          ? permittedTrack.src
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
        gestureSoundtrack={soundtrack}
        musicPosition={musicPosition}
      />
      {sharedRsvpDesigns.includes(templateId) &&
        invitation.rsvp?.enabled &&
        (liveRsvpSlug || privateDraftId) && (
          <section className="studio-rsvp" aria-label="RSVP">
            <div>
              <p>RSVP</p>
              <h2>Will you join us?</h2>
              <MazhaRsvp liveSlug={liveRsvpSlug} production={productionRsvp} />
            </div>
          </section>
        )}
    </>
  );
}
