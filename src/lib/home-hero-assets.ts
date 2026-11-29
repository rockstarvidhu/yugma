export const storefrontArtBase = "/images/storefront/v3";

export function storefrontPhotographyEnabled() {
  return process.env.YUGMA_STOREFRONT_PHOTO_PREVIEW !== "0";
}

export function storefrontPhotoReviewEnabled() {
  return process.env.YUGMA_STOREFRONT_PHOTO_PREVIEW === "1";
}
