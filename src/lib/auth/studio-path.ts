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
