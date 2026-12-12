const studioDraftPath =
  /^\/(?:studio|checkout|publish)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const studioRsvpPath =
  /^\/studio\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/rsvp$/i;

const createPath = /^\/create\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const productPath = /^\/templates\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const accountPaths = new Set([
  "/templates",
  "/studio",
  "/account",
  "/favourites",
  "/cart",
]);

export function studioReturnPath(value: unknown) {
  return typeof value === "string" &&
    (accountPaths.has(value) ||
      studioDraftPath.test(value) ||
      studioRsvpPath.test(value) ||
      (value.length <= 88 &&
        (createPath.test(value) || productPath.test(value))))
    ? value
    : "/templates";
}

export function customerReturnPath(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 1400 ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u0020\u007f]/.test(value)
  )
    return undefined;
  if (
    value === "/" ||
    value === "/studio" ||
    /^\/account\/orders$/.test(value) ||
    studioReturnPath(value) !== "/templates" ||
    /^\/templates\/[a-z0-9-]{1,80}$/.test(value)
  )
    return value;
  const url = new URL(value, "https://yugma.invalid");
  if (
    !/^\/templates(?:[?#]|$)/.test(value) ||
    url.pathname !== "/templates" ||
    (url.hash && url.hash !== "#catalogue-results")
  )
    return undefined;
  for (const key of url.searchParams.keys()) {
    if (
      !["q", "style", "theme", "language", "price", "sort"].includes(key) ||
      url.searchParams.getAll(key).length !== 1 ||
      (url.searchParams.get(key)?.length ?? 0) > 120
    )
      return undefined;
  }
  return url.pathname + url.search + url.hash;
}
