import "server-only";
import { z } from "zod";
import { getVerifiedSession } from "@/lib/auth/server";
import { createServiceClient } from "@/lib/auth/service";
import {
  loadDraft,
  loadOwnedPublishedInvitation,
  weddingLocked,
} from "@/lib/drafts/store";
import { existingPublicationMode } from "@/lib/publish/store";
import { shareSlugSchema } from "@/lib/publish/contract";
import { byteRange } from "@/lib/invitation-audio-response";
import { openStorage } from "./storage";
import { readLimitedBytes } from "./image";
import { MAX_MUSIC_BYTES, mp3Frames, musicError } from "./music";

const headers = {
  "Cache-Control": "private, no-store",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
};
const error = (status: number, message = "Music unavailable.") =>
  Response.json({ message }, { status, headers });
const ref = z.object({
  draft_id: z.uuid(),
  track_id: z.uuid(),
  size_bytes: z.number().int().min(1).max(MAX_MUSIC_BYTES),
});

export async function uploadMusic(request: Request, id: string) {
  try {
    if (!z.uuid().safeParse(id).success) return error(404);
    if (
      request.headers.get("content-type") !== "audio/mpeg" ||
      Number(request.headers.get("content-length")) > MAX_MUSIC_BYTES
    )
      return error(422, musicError);
    const session = await getVerifiedSession();
    if (!session) return error(401, "Sign in to upload music.");
    const draft =
      (await loadDraft(session, id)) ??
      (await loadOwnedPublishedInvitation(session, id));
    if (!draft) return error(404);
    if (await weddingLocked(draft))
      return error(423, "Customization is locked.");
    const storage = openStorage();
    if (!storage) return error(503);
    const bytes = await readLimitedBytes(
      new Response(request.body),
      MAX_MUSIC_BYTES,
    ).catch(() => null);
    const track = bytes && mp3Frames(bytes);
    if (!track) return error(422, musicError);
    const service = createServiceClient();
    const trackId = crypto.randomUUID();
    const args = { p_draft: id, p_owner: session.ownerId, p_track: trackId };
    const reservation = await service.rpc("reserve_invitation_music", {
      ...args,
      p_size: track.length,
    });
    if (reservation.error) throw reservation.error;
    if (reservation.data === "quota")
      return error(
        429,
        "Upload limit reached. Please use your saved music or the template track.",
      );
    if (reservation.data !== "reserved") return error(409);
    const written = await storage.writeMusic(id, trackId, track);
    if (!written.ok) return error(502, "Upload failed. Please try again.");
    const ready = await service.rpc("finish_invitation_music", args);
    if (ready.error) throw ready.error;
    if (!ready.data) {
      await storage.deleteFinal(id, trackId);
      return error(409, "The invitation changed. Reload and try again.");
    }
    return Response.json({ id: trackId }, { headers });
  } catch {
    return error(502, "Music upload failed. Please try again.");
  }
}

export async function readMusic(
  request: Request,
  source: { slug: string } | { draft: string; track: string },
) {
  try {
    const service = createServiceClient();
    let row;
    if ("slug" in source) {
      const mode = existingPublicationMode();
      if (!mode || !shareSlugSchema.safeParse(source.slug).success)
        return error(404);
      row = await service
        .rpc("get_guest_music", { p_slug: source.slug, p_mode: mode })
        .maybeSingle();
    } else {
      const { draft, track } = source;
      if (
        !z.uuid().safeParse(draft).success ||
        !z.uuid().safeParse(track).success
      )
        return error(404);
      const session = await getVerifiedSession();
      if (
        !session ||
        !(
          (await loadDraft(session, draft)) ??
          (await loadOwnedPublishedInvitation(session, draft))
        )
      )
        return error(404);
      row = await service
        .rpc("get_owner_music", {
          p_draft: draft,
          p_owner: session.ownerId,
          p_track: track,
        })
        .maybeSingle();
    }
    const parsed = ref.safeParse(row.data);
    if (row.error || !parsed.success) return error(404);
    const { draft_id, track_id, size_bytes: size } = parsed.data;
    const requested = request.headers.get("range");
    const range = requested ? byteRange(requested, size) : null;
    if (requested && !range)
      return new Response(null, {
        status: 416,
        headers: { ...headers, "Content-Range": "bytes */" + size },
      });
    const length = range ? range.end - range.start + 1 : size;
    const contentRange = range
      ? `bytes ${range.start}-${range.end}/${size}`
      : undefined;
    const response = await openStorage()?.readMusic(
      draft_id,
      track_id,
      range ? `bytes=${range.start}-${range.end}` : undefined,
    );
    // Some storage gateways ignore Range and send the complete object.
    const full = response?.status === 200;
    if (
      !response?.body ||
      (!full && (!range || response.status !== 206)) ||
      response.headers.get("content-type")?.split(";")[0] !== "audio/mpeg" ||
      Number(response.headers.get("content-length")) !==
        (full ? size : length) ||
      (!full &&
        contentRange &&
        response.headers.get("content-range") !== contentRange)
    ) {
      await response?.body?.cancel();
      return error(404);
    }
    const body =
      full && range && length !== size
        ? new Uint8Array(
            (await readLimitedBytes(response, size)).subarray(
              range.start,
              range.end + 1,
            ),
          )
        : response.body;
    return new Response(body, {
      status: range ? 206 : 200,
      headers: {
        ...headers,
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Content-Length": String(length),
        ...(contentRange && { "Content-Range": contentRange }),
      },
    });
  } catch {
    return error(503);
  }
}
