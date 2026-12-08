import { CoverPhoto } from "./CoverPhoto";
import { resolveCoverPhoto, type CoverPhotoSource } from "@/lib/cover-photo";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import type { Invitation } from "@/types/invitation";

type CoverProps = {
  invitation: Invitation;
  privateDraftId?: string;
  publishedCover?: CoverPhotoSource;
  nameHeading?: "h1" | "h3";
};

export function Cover({
  invitation,
  privateDraftId,
  publishedCover,
  nameHeading: NameHeading = "h1",
}: CoverProps) {
  // The schema has no primary event. Show when the celebrations begin.
  const firstStart = Math.min(
    ...invitation.events.map(({ startsAt }) => Date.parse(startsAt)),
  );
  const image = invitation.coverImage;
  const privateAsset = privateDraftId && privatePhotoId(image?.src);
  const coverPhoto =
    publishedCover ??
    (privateAsset && image
      ? { ...image, src: draftMediaPath(privateDraftId, privateAsset) }
      : resolveCoverPhoto(image));
  const weddingDate = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeZone: invitation.timeZone,
  }).format(firstStart);

  const Region = NameHeading === "h1" ? "header" : "div";
  return (
    <Region className="heirloom-cover">
      {coverPhoto && (
        <CoverPhoto
          key={coverPhoto.src}
          photo={coverPhoto}
          privateAsset={Boolean(privateAsset || publishedCover)}
        />
      )}
      <div className="heirloom-cover__veil" aria-hidden="true" />

      <div className="heirloom-cover__content">
        <p className="heirloom-cover__eyebrow">With joy, we invite you</p>
        <NameHeading className="heirloom-cover__names">
          <span>{invitation.couple.partnerOne}</span>{" "}
          <span className="heirloom-cover__ampersand">&amp;</span>{" "}
          <span>{invitation.couple.partnerTwo}</span>
        </NameHeading>
        <p className="heirloom-cover__date">
          {invitation.events.length > 1 && "Celebrations begin "}
          <time dateTime={new Date(firstStart).toISOString()}>
            {weddingDate}
          </time>
        </p>
      </div>
    </Region>
  );
}
