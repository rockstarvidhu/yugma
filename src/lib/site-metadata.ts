export function configuredSiteOrigin() {
  const url = process.env.SITE_URL && URL.parse(process.env.SITE_URL);
  if (
    !url ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    return null;
  if (
    url.protocol === "https:" ||
    (url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  )
    return url;
  return null;
}

export function siteMetadataBase() {
  const host =
    process.env.VERCEL_URL ?? process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (
    configuredSiteOrigin() ??
    (host ? URL.parse(`https://${host}`) : null) ??
    new URL("http://localhost:3000")
  );
}

export function publicIndexingEnabled() {
  const vercelEnv = process.env.VERCEL_ENV;
  return (
    process.env.YUGMA_ALLOW_INDEXING === "true" &&
    configuredSiteOrigin()?.protocol === "https:" &&
    (!vercelEnv || vercelEnv === "production") &&
    process.env.STAGING_INVITATION_PUBLISHING !== "true" &&
    process.env.CHECKOUT_STAGING_POLICIES !== "true"
  );
}

export const brandSocialImage = {
  url: "/brand/yugma-og-brand.png",
  width: 1200,
  height: 630,
  alt: "YUGMA wedding invitations",
};
