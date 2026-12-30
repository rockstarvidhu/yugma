import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  invitationSchema,
  invitationDraftSchema,
} from "@/lib/invitation-schema";
import {
  readEditorSnapshot,
  phoneInvitation,
  prepareStudioPreview,
} from "@/lib/studio/draft-fields";
import {
  Family,
  familyLines,
  heroLocation,
  mainCeremony,
  venueAddress,
  hasPlace,
} from "./wedding-flow";

const couple = { partnerOne: "Dev", partnerTwo: "Leela" };
const wedding = {
  id: "w",
  title: "Wedding",
  startsAt: "2027-02-14T12:00:00+05:30",
  venue: { name: "Palace", address: "River Road", city: "Kochi" },
};
const extra = {
  id: "h",
  title: "Haldi",
  startsAt: "2027-02-13T16:00:00+05:30",
  description: "Wear yellow",
  venue: {
    name: "Garden",
    city: "Thrissur",
    address: "Lake Road",
    mapsUrl: "https://www.google.com/maps?q=Garden",
  },
};
const invite = { couple, timeZone: "Asia/Kolkata", events: [extra, wedding] };
describe("Wedding information", () => {
  it("preserves legacy invitations without city or parent information", () => {
    const legacy = {
      ...invite,
      events: [
        { ...wedding, venue: { name: "Palace", address: "River Road" } },
      ],
    };
    expect(invitationSchema.parse(legacy)).toEqual(legacy);
    expect(
      renderToStaticMarkup(
        <Family couple={{ ...couple, brideParent: " ", groomLate: true }} />,
      ),
    ).not.toMatch(/S\/O|D\/O|Late|·/);
  });
  it("keeps the short location separate from the street address", () => {
    expect(heroLocation(wedding.venue)).toBe("Palace · Kochi");
    expect(heroLocation({ ...wedding.venue, city: undefined })).toBe("Palace");
    expect(heroLocation({ name: "Kochi", city: "kochi" })).toBe("Kochi");
    expect(heroLocation(undefined)).toBe("");
  });
  it("only prefixes a supplied parent, in the selected order", () => {
    expect(
      familyLines({ ...couple, brideParent: "Meera", brideLate: true }),
    ).toEqual(["Dev · D/O Late Meera", "Leela"]);
    expect(
      familyLines({
        ...couple,
        brideSecond: true,
        groomParent: "Ravi",
        brideParent: "Meera",
        groomLate: true,
      }),
    ).toEqual(["Dev · S/O Late Ravi", "Leela · D/O Meera"]);
  });
  it("round trips independent locations and family details through save, reload and both previews", () => {
    const data = {
      ...invite,
      couple: {
        ...couple,
        brideSecond: true,
        brideParent: "Meera",
        brideLate: true,
      },
      events: [
        extra,
        wedding,
        { ...extra, id: "t", title: "Tea", venue: { pending: true as const } },
      ],
    };
    const snapshot = readEditorSnapshot(data, {}).snapshot!;
    const reloaded = invitationDraftSchema.parse(
      JSON.parse(JSON.stringify(snapshot)),
    );
    const guest = invitationSchema.parse(reloaded);
    for (const view of [
      phoneInvitation(reloaded),
      prepareStudioPreview(reloaded).invitation!,
      guest,
    ]) {
      expect(view.couple).toEqual(data.couple);
      expect(mainCeremony(view).venue).toEqual(wedding.venue);
      expect(view.events[0]).toEqual(extra);
      expect(hasPlace(view.events[2].venue)).toBe(false);
      expect(venueAddress(view.events[0].venue)).toBe("Lake Road, Thrissur");
    }
    expect(
      venueAddress({ ...extra.venue, address: "Lake Road, Thrissur" }),
    ).toBe("Lake Road, Thrissur");
  });
  it("rejects an incomplete wedding venue even if another event has a venue", () => {
    expect(
      invitationSchema.safeParse({
        ...invite,
        events: [extra, { ...wedding, venue: { pending: true } }],
      }).success,
    ).toBe(false);
  });
});
