import "server-only";
export function noorPreviewEnabled() {
  return (
    !process.env.VERCEL &&
    (process.env.NODE_ENV === "development" ||
      process.env.YUGMA_NOOR_PREVIEW === "1")
  );
}
