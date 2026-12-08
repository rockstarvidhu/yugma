import "server-only";

import { isAbsolute } from "node:path";
export function noorPreviewEnabled() {
  return (
    !process.env.VERCEL &&
    (process.env.NODE_ENV === "development" ||
      process.env.YUGMA_NOOR_PREVIEW === "1")
  );
}

export function noorReviewAudioFile(requestHeaders: Pick<Headers, "get">) {
  if (!noorPreviewEnabled()) return;
  const host = requestHeaders.get("host");
  const forwarded = requestHeaders.get("x-forwarded-host");
  if (
    !host ||
    !/^(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host) ||
    (forwarded && forwarded !== host) ||
    requestHeaders.get("forwarded") ||
    requestHeaders.get("sec-fetch-site") === "cross-site"
  )
    return;
  const file = process.env.YUGMA_NOOR_REVIEW_AUDIO;
  return file && isAbsolute(file) && file.endsWith(".m4a") ? file : undefined;
}
