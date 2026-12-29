import Image from "next/image";
import type { InvitationDraft } from "@/lib/invitation-schema";
import { draftMediaPath } from "@/lib/media/contract";
import {
  ringsImage,
  choosePhoto,
  sharingOptions,
  weddingCard,
} from "@/lib/publish/sharing";

export function SharingPreview({
  draft,
  draftId,
  onChange,
}: {
  draft: InvitationDraft;
  draftId: string;
  onChange: (choice?: string) => void;
}) {
  const photos = sharingOptions(draft);
  const selected = choosePhoto(photos, draft.sharingPhoto);
  const missing =
    !!draft.sharingPhoto && draft.sharingPhoto !== selected?.assetId;
  const { x = 0.5, y = 0.5, zoom = 1 } = selected?.photo.focalPosition ?? {};
  const card = weddingCard(
    (draft.couple?.partnerOne?.trim() || "First name") +
      " & " +
      (draft.couple?.partnerTwo?.trim() || "Second name"),
  );
  const origin = x * 100 + "% " + y * 100 + "%";
  return (
    <section className="grid min-w-0 gap-3 pt-5" aria-label="Sharing preview">
      <h3 className="font-editorial text-2xl">Sharing preview</h3>
      <label className="studio-field">
        Link preview photo
        <select
          className="w-full rounded-lg border p-3"
          value={draft.sharingPhoto ?? ""}
          onChange={(e) => onChange(e.target.value || undefined)}
        >
          <option value="">Automatic · cover or gallery</option>
          {photos.map((p) => (
            <option key={p.assetId} value={p.assetId}>
              {p.label}
            </option>
          ))}
          {missing && (
            <option disabled value={draft.sharingPhoto}>
              Photo removed · automatic
            </option>
          )}
        </select>
      </label>
      <div
        className="flex min-w-0 items-center gap-3 rounded-xl bg-[#e7ecdf] p-3 text-[#17382b]"
        aria-label="WhatsApp link preview"
      >
        <div className="relative size-20 shrink-0 overflow-hidden rounded-lg">
          <Image
            unoptimized
            fill
            src={
              selected
                ? draftMediaPath(draftId, selected.assetId)
                : ringsImage.url
            }
            alt={selected ? "Selected invitation photo" : "Wedding rings"}
            style={{
              objectFit: selected ? "cover" : "contain",
              objectPosition: origin,
              transformOrigin: origin,
              transform: "scale(" + zoom + ")",
            }}
          />
        </div>
        <div className="grid min-w-0 gap-1 text-sm leading-snug [overflow-wrap:anywhere]">
          <strong>{card.title}</strong>
          <span>{card.description}</span>
          <small>www.yugma.co.in</small>
        </div>
      </div>
      <small>
        {missing
          ? "Your selected photo was removed. Automatic selection is on. "
          : !photos.length
            ? "Add a photo in the gallery to personalize this preview. "
            : ""}
        Anyone who receives the link may see this preview. Messaging apps may
        keep a copy.
      </small>
    </section>
  );
}
