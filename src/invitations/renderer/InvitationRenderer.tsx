import { templateRegistry } from "@/templates/registry";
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
  registry = templateRegistry,
}: InvitationTemplateProps & {
  templateId: string;
  registry?: typeof templateRegistry;
}) {
  const template = registry.get(templateId);
  if (!template)
    return <p role="status">This invitation template is unavailable.</p>;
  const Template = template.Component;
  return (
    <Template
      invitation={invitation}
      trustedImageOrigin={trustedImageOrigin}
      privateDraftId={privateDraftId}
      publishedCover={publishedCover}
      publishedPhotos={publishedPhotos}
      embedded={embedded}
      liveRsvpSlug={liveRsvpSlug}
    />
  );
}
