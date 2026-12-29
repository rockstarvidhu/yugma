import type { Invitation, InvitationImage } from "@/lib/invitation-schema";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { mazhaSamplePhotos } from "@/templates/mazha/sample";
import { noorDemoPhotos } from "@/templates/noor/sample";
import { gazettePhotos } from "@/templates/wedding-gazette/content";
import { albumPhotos } from "@/templates/all-of-us/AllOfUs";
import { sheetPhotos } from "@/templates/contact-sheet/ContactSheet";
import { demoPhotos } from "@/templates/wedding-issue/WeddingIssue";
import { hoursPhotos } from "@/templates/after-hours/AfterHours";
import { skyPhotos } from "@/templates/under-the-same-sky/UnderTheSameSky";
import { encorePhotos } from "@/templates/encore/sample";
import { scribbledSamplePhotos } from "@/templates/scribbled-with-love/sample";
import { entreNousSamplePhotos } from "@/templates/entre-nous/content";
import type {
  PublishedScrapbookPhotos,
  InvitationTemplateProps,
} from "@/templates/types";

// Only the live editor gets sample photos. Full previews, saved drafts and
// published invitations receive the customer's own media without these props.
export function previewFrames(
  key: string,
  invitation: Invitation,
  draftId: string,
): Pick<
  InvitationTemplateProps,
  "publishedGallery" | "publishedCover" | "publishedPhotos"
> {
  function privateImage(photo?: InvitationImage) {
    const id = privatePhotoId(photo?.src);
    return id && photo
      ? { ...photo, src: draftMediaPath(draftId, id) }
      : undefined;
  }
  const cover = privateImage(invitation.coverImage);
  function album(defaults: (InvitationImage | undefined)[], first = true) {
    const slots = defaults.slice(first ? 1 : 0);
    invitation.gallery?.forEach((p, i) => {
      const image = privateImage(p);
      if (image) slots[p.position ?? i] = image;
    });
    return {
      publishedCover: cover ?? (first ? defaults[0] : undefined),
      publishedGallery: slots.flatMap((p, position) =>
        p ? [{ ...p, position }] : [],
      ),
    };
  }
  const demo = { invitation, demo: true };
  switch (key) {
    case "mazha":
      return invitation.mazha?.edition === "backwaters"
        ? album(mazhaSamplePhotos)
        : {};
    case "noor":
      return album(noorDemoPhotos, false);
    case "wedding-gazette":
      return album(gazettePhotos);
    case "under-the-same-sky":
      return album(skyPhotos(demo));
    case "after-hours": {
      const p = hoursPhotos(demo);
      return album([
        p.cover,
        p.letter,
        p.closing,
        p.evening,
        p.attire,
        ...p.events,
      ]);
    }
    case "all-of-us":
    case "contact-sheet": {
      const frames =
        key === "all-of-us" ? albumPhotos(demo) : sheetPhotos(demo);
      // Both demo walls place their opening portrait in the fifth tile.
      [frames[0], frames[4]] = [frames[4], frames[0]];
      return album(frames);
    }
    case "wedding-issue":
      return album(demoPhotos);
    case "kalyani":
    case "scribbled-with-love":
    case "nayanakavya": {
      const publishedPhotos: PublishedScrapbookPhotos = {
        ...(key === "nayanakavya"
          ? entreNousSamplePhotos
          : key === "kalyani"
            ? encorePhotos
            : scribbledSamplePhotos),
      };
      const chosen =
        key === "nayanakavya"
          ? invitation.entreNous?.photos
          : invitation.scribbled?.photos;
      for (const [slot, p] of Object.entries(chosen ?? {})) {
        const image = privateImage(p);
        if (image)
          publishedPhotos[slot as keyof PublishedScrapbookPhotos] = image;
      }
      return {
        publishedCover:
          cover ?? (key === "kalyani" ? encorePhotos.cover : undefined),
        publishedPhotos,
      };
    }
    default:
      return {};
  }
}
