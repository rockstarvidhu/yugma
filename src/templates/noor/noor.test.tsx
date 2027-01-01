import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  cleanup,
  render,
  screen,
  within,
  fireEvent,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  invitationSchema,
  invitationDraftSchema,
} from "@/lib/invitation-schema";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { templateRegistry } from "@/templates/registry";
import { prepareStudioPreview } from "@/lib/studio/draft-fields";
import { NoorInvitation } from "./NoorInvitation";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import { noorSample, noorDemoPhotos } from "./sample";

beforeEach(() =>
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  ),
);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe("Noor private invitation", () => {
  it("lists the invitation publicly and binds Arziyan to opening", () => {
    expect(templateRegistry.get("noor")).toMatchObject({
      listing: { demoUrl: "/demo/noor" },
      Component: NoorInvitation,
    });
    expect(templateRegistry.get("noor")?.defaultSoundtrack).toEqual({
      src: "/media/soundtracks/arziyan.mp3",
      startOn: "open",
    });
    expect(getStorefrontCatalogue().some((x) => x.templateId === "noor")).toBe(
      true,
    );
  });
  it("waits for Open Invitation and respects the saved Studio music switch", () => {
    const props = { templateId: "noor", invitation: noorSample };
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    const { container, rerender } = render(<InvitationRenderer {...props} />);
    expect(container.querySelectorAll("audio")).toHaveLength(1);
    expect(container.querySelector("audio")).toHaveAttribute(
      "src",
      "/media/soundtracks/arziyan.mp3",
    );
    expect(screen.getByRole("dialog")).not.toHaveTextContent(/Noor|نُور/i);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Open Invitation" }));
    expect(play).toHaveBeenCalledOnce();
    rerender(<InvitationRenderer {...props} embedded />);
    expect(
      container.querySelector("audio,dialog.invitation-opening"),
    ).toBeNull();
    rerender(
      <InvitationRenderer
        {...props}
        localSoundtrack
        invitation={{ ...props.invitation, music: { enabled: false } }}
      />,
    );
    expect(container.querySelector("audio")).toBeNull();
  });
  it("round-trips edited bilingual and religious copy through the canonical draft and preview", () => {
    const changed = {
      ...noorSample,
      noor: {
        ...noorSample.noor,
        partnerOneArabic: "عبد الرحمن",
        verse: "نص تجريبي",
        citation: "Review copy",
      },
      events: [...noorSample.events].reverse(),
    };
    const saved = invitationDraftSchema.parse(changed);
    expect(prepareStudioPreview(saved).invitation).toEqual(
      invitationSchema.parse(changed),
    );
    const { container } = render(<NoorInvitation invitation={changed} />);
    expect(container.querySelector(".nr-names-ar")).toHaveTextContent(
      "عبد الرحمن وعائشة",
    );
    expect(screen.getByText("نص تجريبي")).toHaveAttribute("dir", "rtl");
    expect(
      [...container.querySelectorAll(".nr-event h2 em")].map(
        (el) => el.textContent,
      ),
    ).toEqual(["Walima", "Nikah", "Mehendi"]);
    expect(container.querySelector(".nr-hero time")).toHaveTextContent(
      "14 February 2027",
    );
  });
  it("omits empty or disabled sections and avoids silently inferring Arabic names", () => {
    render(
      <NoorInvitation
        invitation={{
          ...noorSample,
          noor: { showVerse: false, showBlessing: false },
          rsvp: { enabled: false },
        }}
      />,
    );
    expect(screen.queryByLabelText("Wedding verse")).toBeNull();
    expect(screen.queryByText("Our memories.")).toBeNull();
    expect(screen.queryByRole("form")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Zayn & Aisha",
    );
    expect(
      screen.getByRole("link", { name: "Continue to the invitation" }),
    ).toHaveAttribute("href", expect.stringContaining("#"));
  });
  it("uses the selected event instant across a timezone calendar boundary", () => {
    const changed = {
      ...noorSample,
      timeZone: "America/Los_Angeles",
      noor: { mainEventId: "nikah" },
      events: noorSample.events.map((e) =>
        e.id === "nikah" ? { ...e, startsAt: "2028-03-01T01:00:00Z" } : e,
      ),
    };
    const { container } = render(<NoorInvitation invitation={changed} />);
    expect(container.querySelector(".nr-hero time")).toHaveTextContent(
      "29 February 2028",
    );
    expect(container.querySelector(".nr-count time")).toHaveAttribute(
      "dateTime",
      "2028-03-01T01:00:00Z",
    );
  });
  it("shows only resolved private images or explicit demo photographs", () => {
    const photo = {
      src: "https://media.yugma.invalid/12345678-1234-4234-8234-123456789abc",
      alt: "Fictional portrait",
      focalPosition: { x: 0.2, y: 0.8 },
    };
    const invitation = {
      ...noorSample,
      gallery: [
        photo,
        { src: "https://example.org/untrusted.jpg", alt: "External" },
      ],
    };
    const { rerender, container } = render(
      <NoorInvitation invitation={invitation} />,
    );
    expect(container.querySelector(".nr-gallery")).toBeNull();
    rerender(<NoorInvitation invitation={invitation} privateDraftId="qa" />);
    expect(
      screen.getByRole("img", { name: "Fictional portrait" }),
    ).toHaveAttribute("src", expect.stringContaining("/api/drafts/qa/media/"));
    expect(screen.queryByAltText("External")).toBeNull();
    rerender(
      <NoorInvitation invitation={noorSample} demoPhotos={noorDemoPhotos} />,
    );
    expect(container.querySelectorAll(".nr-sweep")).toHaveLength(2);
  });
  it("pairs optional parent lines with the right names only in the formal invitation", () => {
    const { container, rerender } = render(
      <NoorInvitation invitation={noorSample} />,
    );
    const formal = screen.getByRole("region", { name: "Formal invitation" });
    expect(formal).toHaveTextContent(/With the blessings of our families/i);
    expect(formal.querySelector("h2 [lang=ar]")).toHaveTextContent(
      "زين وعائشة",
    );
    expect(container.querySelector(".nr-hero")).not.toHaveTextContent(
      /S\/o|D\/o/,
    );
    const partners = formal.querySelectorAll(".nr-partner");
    expect(partners[0].querySelector("em")).toHaveTextContent("Zayn");
    expect(partners[0].querySelector(".nr-parents")).toHaveTextContent(
      "S/o Mr. Ibrahim & Mrs. Fathima",
    );
    expect(partners[1].querySelector("em")).toHaveTextContent("Aisha");
    expect(partners[1].querySelector(".nr-parents")).toHaveTextContent(
      "D/o Mr. Ahmed & Mrs. Zainab",
    );
    expect(formal.querySelector(".yg-families")).toBeNull();
    rerender(
      <NoorInvitation
        invitation={{
          ...noorSample,
          weddingStory: {
            partnerOne: " ",
            partnerTwo: "S/o Kiran",
            text: "Our first meeting",
          },
        }}
      />,
    );
    expect(formal.querySelectorAll(".nr-parents")).toHaveLength(1);
    expect(partners[1]).toHaveTextContent("S/o Kiran");
    expect(formal).toHaveTextContent("Our first meeting");
    rerender(
      <NoorInvitation
        invitation={{ ...noorSample, weddingStory: undefined }}
      />,
    );
    expect(formal.querySelector(".nr-parents")).toBeNull();
    expect(formal.querySelector(".nr-ampersand")).toHaveTextContent("&");
  });
  it("keeps the Nikah date on the hero and provides directions for every ceremony", () => {
    const { container } = render(
      <NoorInvitation invitation={noorSample} demoPhotos={noorDemoPhotos} />,
    );
    expect(container.querySelector(".nr-hero time")).toHaveTextContent(
      /^14 February 2027$/,
    );
    expect(container.querySelector(".nr-formal")).not.toHaveTextContent(
      /Sunday|The Courtyard|February/,
    );
    expect(container).not.toHaveTextContent(
      /Asia\/Kolkata|Copy address|Fictional sample photographs/,
    );
    const events = within(
      screen.getByRole("region", { name: "Wedding festivities" }),
    );
    expect(events.getAllByText("Kochi, Kerala")).toHaveLength(3);
    const links = events.getAllByRole("link", { name: /Get directions/ });
    expect(links).toHaveLength(3);
    for (const link of links)
      expect(
        new URL(link.getAttribute("href")!).searchParams.get("destination"),
      ).toContain("Garden Lane");
    expect(screen.getByText("The Wedding Venue")).toBeVisible();
  });
  it("deduplicates venues and keeps street details in the map destination only", () => {
    const base = noorSample.events[0];
    const events = [
      base,
      { ...base, id: "two" },
      {
        ...base,
        id: "three",
        venue: { ...base.venue, coordinates: { latitude: 10, longitude: 76 } },
      },
    ];
    render(<NoorInvitation invitation={{ ...noorSample, events }} />);
    const venues = within(
      screen.getByRole("region", { name: "Wedding venues" }),
    );
    expect(
      venues.getAllByRole("heading", { name: base.venue.name }),
    ).toHaveLength(2);
    const links = venues.getAllByRole("link", {
      name: "Get directions to The Courtyard",
    });
    expect(links).toHaveLength(2);
    expect(venues.getAllByText("Kochi, Kerala")).toHaveLength(2);
    expect(venues.queryByText(/Garden Lane/)).toBeNull();
    expect(
      links.map((link) =>
        new URL(link.getAttribute("href")!).searchParams.get("destination"),
      ),
    ).toEqual([expect.stringContaining("Garden Lane"), "10,76"]);
    for (const link of links)
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
  it("rehearses a decline without requiring guest count or issuing network writes", () => {
    const transport = vi.fn();
    vi.stubGlobal("fetch", transport);
    render(<NoorInvitation invitation={noorSample} />);
    fireEvent.click(screen.getByLabelText("Regretfully, I can’t make it"));
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "Fictional guest" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Try RSVP" }));
    expect(screen.getByRole("status")).toHaveTextContent("not sent or saved");
    expect(transport).not.toHaveBeenCalled();
  });
  it("keeps the rehearsal disabled in server HTML and the sacred text present", () => {
    const html = renderToStaticMarkup(
      <NoorInvitation invitation={noorSample} />,
    );
    expect(html).toContain('class="nr-response" disabled=""');
    expect(html).toContain(noorSample.noor!.verse!);
  });
});
