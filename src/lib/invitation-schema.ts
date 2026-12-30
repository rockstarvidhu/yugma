import { z } from "@/lib/browser-schema";

export const MAX_EVENTS = 5;
export const MAX_TEMPLE_EVENT_FLOWS = 20;
export const MAX_TEMPLE_EVENT_PAGES = 8;
export const MAX_GALLERY_IMAGES = 20;

const text = (label: string, maxLength: number) =>
  z.string().trim().min(1, `${label} is required.`).max(maxLength);
const optionalText = (label: string, maxLength: number) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .pipe(text(label, maxLength).optional())
    .optional();
const webUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(2048)
    .pipe(z.url({ error: `${label} must be a valid URL.` }))
    .refine((value) => {
      try {
        const url = new URL(value);
        return (
          ["http:", "https:"].includes(url.protocol) &&
          !url.username &&
          !url.password
        );
      } catch {
        return false;
      }
    }, `${label} must use HTTP/HTTPS without credentials.`);

export const timeZoneSchema = text("IANA timezone", 100).refine((value) => {
  if (/^[+-]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format(0);
    return true;
  } catch {
    return false;
  }
}, "Use a valid IANA timezone, such as Asia/Kolkata or Europe/London.");

const eventDateTime = z
  .string()
  .max(64)
  .pipe(z.iso.datetime({ offset: true }))
  .refine(
    (value) => Number.isFinite(Date.parse(value)),
    "Use a valid calendar date and time with an offset or Z.",
  );

// Partner values remain display names, preserving the existing couple structure.
export const partnerSchema = text("Partner name", 80);
export const coupleSchema = z.object({
  partnerOne: partnerSchema,
  partnerTwo: partnerSchema,
  brideSecond: z.boolean().optional(),
  brideParent: optionalText("Bride’s parent", 160),
  groomParent: optionalText("Groom’s parent", 160),
  brideLate: z.boolean().optional(),
  groomLate: z.boolean().optional(),
});
export const focalPositionSchema = z.object({
  zoom: z.number().min(1).max(2.5).optional(),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});
export const invitationImageSchema = z.object({
  position: z
    .number()
    .int()
    .min(0)
    .max(MAX_GALLERY_IMAGES - 1)
    .optional(),
  src: webUrl("Image URL"),
  alt: text("Image description", 240),
  caption: optionalText("Image caption", 500),
  focalPosition: focalPositionSchema.optional(),
});

// Optional editorial content. Photograph fields use the canonical image contract.
export const scribbledPhotoSlots = [
  "storyPortrait",
  "storyDetail",
  "galleryPortrait",
  "gallerySunset",
  "galleryHands",
] as const;

export const kalyaniPhotoSlots = [
  ...scribbledPhotoSlots,
  "childhoodOne",
  "childhoodTwo",
] as const;

export const eventMotifs = [
  "haldi",
  "mehendi",
  "sangeet",
  "wedding-rings",
  "reception",
  "engagement",
  "wedding-bells",
  "ceremony-arch",
  "welcome-dinner",
  "celebration",
  "none",
] as const;

const scribbledDetailsSchema = z.strictObject({
  heroMode: z.enum(["illustration", "photo"]).optional(),
  customEventOrder: z.boolean().optional(),
  annotation: optionalText("Cover annotation", 160),
  announcement: optionalText("Announcement", 120),
  city: optionalText("Celebration city", 120),
  storyHeading: optionalText("Story heading", 120),
  storyEnding: optionalText("Second story note", 500),
  memoriesNote: optionalText("Memories note", 240),
  dateOnlyEventIds: z
    .array(text("Date-only event ID", 100))
    .max(MAX_EVENTS)
    .optional(),
  photos: z
    .strictObject({
      storyPortrait: invitationImageSchema.strict().optional(),
      storyDetail: invitationImageSchema.strict().optional(),
      galleryPortrait: invitationImageSchema.strict().optional(),
      gallerySunset: invitationImageSchema.strict().optional(),
      galleryHands: invitationImageSchema.strict().optional(),
      childhoodOne: invitationImageSchema.strict().optional(),
      childhoodTwo: invitationImageSchema.strict().optional(),
    })
    .optional(),
});

export const terraceDisplayFonts = ["cormorant", "georgia", "modern"] as const;
export const terraceBodyFonts = ["sans", "serif"] as const;
export const TERRACE_SWATCH_COUNT = 5;

const terraceDetailsSchema = z.strictObject({
  customEventOrder: z.boolean().optional(),
  displayFont: z.enum(terraceDisplayFonts).optional(),
  bodyFont: z.enum(terraceBodyFonts).optional(),
  story: optionalText("Our story", 2400),
  attire: z
    .strictObject({
      enabled: z.boolean(),
      note: optionalText("Attire guidance", 500),
      palette: z
        .array(
          z.strictObject({
            color: z
              .string()
              .regex(/^#[0-9a-f]{6}$/i, "Use a six-digit hex color."),
            name: optionalText("Color name", 40),
          }),
        )
        .length(TERRACE_SWATCH_COUNT)
        .optional(),
    })
    .optional(),
});

export const entreNousPhotoSlots = [
  "partnerOneEyes",
  "partnerTwoEyes",
  "partnerOnePortrait",
  "partnerTwoPortrait",
  "gallerySea",
  "galleryTogether",
  "galleryFlowers",
] as const;

const entreNousDetailsSchema = z.strictObject({
  story: optionalText("Our story", 2400),
  partnerOneBio: optionalText("First partner introduction", 500),
  partnerTwoBio: optionalText("Second partner introduction", 500),
  photos: z
    .partialRecord(z.enum(entreNousPhotoSlots), invitationImageSchema.strict())
    .optional(),
});

const noorDetailsSchema = z.strictObject({
  partnerOneArabic: optionalText("First Arabic name", 80),
  partnerTwoArabic: optionalText("Second Arabic name", 80),
  mainEventId: optionalText("Wedding event", 100),
  bismillah: optionalText("Invocation", 240),
  formal: optionalText("Arabic invitation", 500),
  verse: optionalText("Verse", 800),
  translation: optionalText("Verse translation", 800),
  citation: optionalText("Verse citation", 160),
  blessing: optionalText("Blessing", 800),
  blessingEnglish: optionalText("Translated blessing", 800),
  gratitude: optionalText("Closing Arabic phrase", 200),
  showVerse: z.boolean().optional(),
  showBlessing: z.boolean().optional(),
});
const mazhaDetailsSchema = z.strictObject({
  // Absent on existing drafts and published invitations. Never default on read.
  edition: z.literal("backwaters").optional(),
  countdown: z.boolean().optional(),
  heading: optionalText("Invitation heading", 160),
  blessing: optionalText("Family blessing", 500),
  mainEventId: optionalText("Main event ID", 100),
});

export const weddingVenueSchema = z.object({
  city: optionalText("City / location", 120),
  name: text("Venue name", 120),
  address: text("Venue address", 240),
  coordinates: z
    .strictObject({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    })
    .optional(),
  placeId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{1,256}$/, "Enter a valid place ID.")
    .optional(),
  arrivalNote: optionalText("Arrival note", 300),
  mapsUrl: webUrl("Map URL").optional(),
});
// A secondary event may be announced before the location is final.
const pendingVenue = weddingVenueSchema.extend({
  pending: z.literal(true),
  name: z.string().trim().max(120).default(""),
  address: z.string().trim().max(240).default(""),
});
export const weddingEventSchema = z.object({
  id: text("Event ID", 100),
  templePageId: text("Event page ID", 100).optional(),
  title: text("Event name", 100),
  arabicTitle: optionalText("Arabic ceremony name", 100),
  startsAt: eventDateTime,
  endsAt: eventDateTime.optional(),
  motif: z.enum(eventMotifs).optional(),
  venue: z.union([pendingVenue, weddingVenueSchema]),
  location: optionalText("Event location", 240),
  description: optionalText("Ceremony description", 500),
  dressCode: optionalText("Dress code", 100),
});

const templeDetailsSchema = z.strictObject({
  partnerOneBio: optionalText("First partner introduction", 500),
  partnerTwoBio: optionalText("Second partner introduction", 500),
  story: optionalText("Our story", 2400),
  mainEventId: optionalText("Save the date ceremony", 100),
  eventPages: z
    .array(
      z.strictObject({
        id: text("Event page ID", 100),
        title: optionalText("Event page title", 100),
      }),
    )
    .max(MAX_TEMPLE_EVENT_PAGES)
    .optional(),
});

function checkProgramme(
  data: {
    events?: readonly {
      id: string;
      templePageId?: string;
      startsAt?: string;
      endsAt?: string;
    }[];
    temple?: z.infer<typeof templeDetailsSchema>;
  },
  ctx: z.RefinementCtx,
) {
  const events = data.events ?? [];
  checkEventIds(events, ctx);
  if (!data.temple && events.length > MAX_EVENTS) {
    ctx.addIssue({
      code: "too_big",
      origin: "array",
      maximum: MAX_EVENTS,
      inclusive: true,
      path: ["events"],
      message: `An invitation can include at most ${MAX_EVENTS} wedding functions.`,
    });
  }
  const ids = new Set<string>();
  data.temple?.eventPages?.forEach(({ id }, index) => {
    if (ids.has(id))
      ctx.addIssue({
        code: "custom",
        path: ["temple", "eventPages", index, "id"],
        message: "Event pages must have unique IDs.",
      });
    ids.add(id);
  });
  events.forEach(({ templePageId }, index) => {
    if (templePageId && !ids.has(templePageId))
      ctx.addIssue({
        code: "custom",
        path: ["events", index, "templePageId"],
        message: "Choose an existing page for this event flow.",
      });
  });
}

function checkEventIds(
  events: readonly { id: string; startsAt?: string; endsAt?: string }[],
  ctx: z.RefinementCtx,
) {
  const ids = new Set<string>();
  events.forEach((event, index) => {
    if (
      event.startsAt &&
      event.endsAt &&
      Date.parse(event.endsAt) <= Date.parse(event.startsAt)
    )
      ctx.addIssue({
        code: "custom",
        path: ["events", index, "endsAt"],
        message: "End must follow the ceremony start.",
      });
    if (ids.has(event.id))
      ctx.addIssue({
        code: "custom",
        path: ["events", index, "id"],
        message: "Event IDs must be unique within an invitation.",
      });
    ids.add(event.id);
  });
}

export const invitationSchema = z
  .object({
    babyName: optionalText("Baby name", 80),
    baptismChild: z.enum(["son", "daughter"]).optional(),
    baptismCopy: z
      .strictObject({
        coverTitle: optionalText("Cover title", 100),
        coverPrefix: optionalText("Line above the baby name", 100),
        openLabel: optionalText("Open button", 100),
        heroIntro: optionalText("Invitation introduction", 100),
        heroTitle: optionalText("Invitation heading", 100),
        heroLine: optionalText("Line below the invitation heading", 100),
        countdownComplete: optionalText("Message when the countdown ends", 100),
        parentsKicker: optionalText("Line above the parents’ names", 100),
        albumTitle: optionalText("Album heading", 100),
        directionsLabel: optionalText("Directions button", 100),
        thanksTitle: optionalText("Closing heading", 100),
        signoff: optionalText("Sign-off before the parents’ names", 100),
      })
      .optional(),
    couple: coupleSchema,
    scribbled: scribbledDetailsSchema.optional(),
    terrace: terraceDetailsSchema.optional(),
    entreNous: entreNousDetailsSchema.optional(),
    mazha: mazhaDetailsSchema.optional(),
    noor: noorDetailsSchema.optional(),
    temple: templeDetailsSchema.optional(),
    timeZone: timeZoneSchema,
    rsvp: z.strictObject({ enabled: z.boolean() }).optional(),
    music: z
      .strictObject({
        enabled: z.boolean(),
        uploadId: z.uuid().optional(),
        useUpload: z.boolean().optional(),
      })
      .optional(),
    welcomeNote: optionalText("Welcome note", 500),
    closingNote: optionalText("Closing note", 500),
    hosts: z.array(text("Host name", 80)).max(10).optional(),
    showCountdown: z.boolean().optional(),
    showVenueImage: z.boolean().optional(),
    issueVenue: invitationImageSchema.strict().optional(),
    coverImage: invitationImageSchema.optional(),
    gallery: z.array(invitationImageSchema).max(MAX_GALLERY_IMAGES).optional(),
    events: z
      .array(weddingEventSchema)
      .min(1, "Add at least one wedding function.")
      .max(MAX_TEMPLE_EVENT_FLOWS),
  })
  .superRefine((invitation, ctx) => {
    checkProgramme(invitation, ctx);
    const mainId =
      invitation.mazha?.mainEventId ??
      invitation.temple?.mainEventId ??
      invitation.noor?.mainEventId;
    const designated =
      invitation.events.find((e) => mainId && e.id === mainId) ??
      invitation.events.find(
        (e) => e.motif === "wedding-rings" && !e.templePageId,
      ) ??
      invitation.events.find(
        (e) => /^(the )?wedding( ceremony)?$/i.test(e.title) && !e.templePageId,
      );
    if (
      designated
        ? "pending" in designated.venue
        : invitation.events.every((e) => "pending" in e.venue)
    )
      ctx.addIssue({
        code: "custom",
        path: ["events"],
        message: "Add the wedding venue.",
      });
    if (
      invitation.temple &&
      invitation.events.every((event) => event.templePageId)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["events"],
        message: "Add at least one event flow to Wedding celebrations.",
      });
    }
  });

const draftEventSchema = weddingEventSchema
  .extend({
    venue: weddingVenueSchema
      .extend({ pending: z.literal(true) })
      .partial()
      .strict(),
  })
  .partial()
  .required({ id: true })
  .strict();

const draftImageSchema = invitationImageSchema
  .extend({ focalPosition: focalPositionSchema.strict().optional() })
  .strict();

export const invitationDraftSchema = z
  .strictObject({
    ...invitationSchema.shape,
    sharingPhoto: z.uuid(),
    couple: coupleSchema.partial().strict(),
    coverImage: draftImageSchema,
    gallery: z.array(draftImageSchema).max(MAX_GALLERY_IMAGES),
    events: z.array(draftEventSchema).max(MAX_TEMPLE_EVENT_FLOWS),
  })
  .partial()
  .superRefine(checkProgramme);

export type Invitation = z.infer<typeof invitationSchema>;
export type TerraceDetails = z.infer<typeof terraceDetailsSchema>;
export type InvitationDraft = z.infer<typeof invitationDraftSchema>;
export type WeddingEvent = z.infer<typeof weddingEventSchema>;
export type WeddingVenue = z.infer<typeof weddingVenueSchema>;
export type Partner = z.infer<typeof partnerSchema>;
export type Couple = z.infer<typeof coupleSchema>;
export type InvitationImage = z.infer<typeof invitationImageSchema>;
export type FocalPosition = z.infer<typeof focalPositionSchema>;
// Raw form input can contain blank optional text; parsing normalizes it to undefined.
export type InvitationInput = z.input<typeof invitationSchema>;
