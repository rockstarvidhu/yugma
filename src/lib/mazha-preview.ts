import "server-only";

export function mazhaPreviewEnabled() {
  return (
    !process.env.VERCEL &&
    (process.env.NODE_ENV === "development" ||
      process.env.YUGMA_MAZHA_PREVIEW === "1")
  );
}

export function studioTemplateVisible(template: { draftOnlyName?: string }) {
  return !template.draftOnlyName || mazhaPreviewEnabled();
}
