const studioDraftPath =
  /^\/(?:studio|checkout|publish)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const studioRsvpPath =
  /^\/studio\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/rsvp$/i;

const createPath = /^\/create\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function studioReturnPath(value: unknown) {
  return typeof value === "string" &&
    (value === "/studio" ||
      studioDraftPath.test(value) ||
      studioRsvpPath.test(value) ||
      (value.length <= 88 && createPath.test(value)))
    ? value
    : "/studio";
}
