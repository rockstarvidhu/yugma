import "server-only";

import { isAbsolute } from "node:path";
import { headers } from "next/headers";

export function localInvitationAudioFile(headers: Pick<Headers, "get">) {
  if (process.env.NODE_ENV !== "development") return;
  const host = headers.get("host");
  if (!host || !/^127\.0\.0\.1(?::\d+)?$/.test(host)) return;
  if (
    headers.get("x-forwarded-host") &&
    headers.get("x-forwarded-host") !== host
  )
    return;
  if (headers.get("sec-fetch-site") === "cross-site") return;
  const file = process.env.YUGMA_LOCAL_INVITATION_AUDIO;
  return file && isAbsolute(file) && file.endsWith(".m4a") ? file : undefined;
}

export async function localInvitationAudioEnabled() {
  if (
    process.env.NODE_ENV !== "development" ||
    !process.env.YUGMA_LOCAL_INVITATION_AUDIO
  )
    return false;
  return Boolean(localInvitationAudioFile(await headers()));
}
