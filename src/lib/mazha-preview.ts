import "server-only";
import { noorPreviewEnabled } from "./noor-preview";

export function mazhaPreviewEnabled() {
  return (
    !process.env.VERCEL &&
    (process.env.NODE_ENV === "development" ||
      process.env.YUGMA_MAZHA_PREVIEW === "1")
  );
}

export function studioTemplateVisible(template: {
  id?: string;
  draftOnlyName?: string;
}) {
  if (template.id === "noor") return noorPreviewEnabled();
  return !template.draftOnlyName || mazhaPreviewEnabled();
}

export function mazhaAudioRequestAllowed(headers: Pick<Headers, "get">) {
  if (!mazhaPreviewEnabled()) return false;
  const host = headers.get("host");
  const forwarded = headers.get("x-forwarded-host");
  return Boolean(
    host &&
    /^(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/.test(host) &&
    (!forwarded || forwarded === host) &&
    headers.get("sec-fetch-site") !== "cross-site",
  );
}
