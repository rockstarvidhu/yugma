import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { WeddingIssue } from "./wedding-issue/WeddingIssue";
import { issueDemo } from "./wedding-issue/content";
import { UnderTheSameSky } from "./under-the-same-sky/UnderTheSameSky";
import { skyDemo } from "./under-the-same-sky/content";

afterEach(cleanup);

it.each([
  {
    Template: WeddingIssue,
    sample: issueDemo,
    cover: "#cover",
    agenda: "#agenda",
    venue: "#venue",
    date: "6 February 2027",
  },
  {
    Template: UnderTheSameSky,
    sample: skyDemo,
    cover: "#top",
    agenda: "#events",
    venue: "#place",
    date: "14 February 2027",
  },
])(
  "shows the wedding date and individual ceremony destinations in $cover",
  async ({ Template, sample, cover, agenda, venue, date }) => {
    const pin = "https://maps.google.com/?q=Rose+Hall";
    const invitation = {
      ...sample,
      events: sample.events.map((e, i) =>
        i
          ? e
          : {
              ...e,
              dressCode: "Bright linens",
              venue: {
                name: "Rose Hall",
                address: "Lake Road, Kochi, Kerala",
                mapsUrl: pin,
              },
            },
      ),
    };
    const { container, rerender } = render(
      <Template invitation={invitation} embedded />,
    );
    const frame = container.querySelector("iframe")!;
    const doc = frame.contentDocument!;
    doc.open();
    doc.write('<div id="invitation"></div>');
    doc.close();
    await waitFor(() => expect(doc.readyState).toBe("complete"));
    fireEvent.load(frame);
    expect(doc.querySelector(cover + " time")?.textContent).toBe(date);
    expect(doc.querySelector(cover)?.textContent).not.toMatch(
      /Schedule|directions|Palace|4:00/i,
    );
    const events = doc.querySelectorAll(agenda + " article");
    expect(events).toHaveLength(3);
    expect(events[0].textContent).toContain("Rose Hall, Kochi");
    expect(events[0].textContent).not.toMatch(/Bright linens|Lake Road/);
    for (const [i, event] of events.entries()) {
      const link = event.querySelector("a");
      expect(link?.textContent).toContain("Get directions");
      expect(link?.getAttribute("href")).toBe(
        invitation.events[i].venue.mapsUrl,
      );
    }
    expect(doc.querySelector(venue)?.textContent).toMatch(/Wedding venue/i);
    expect(doc.querySelector(venue + " a")?.getAttribute("href")).toBe(
      sample.events[2].venue.mapsUrl,
    );
    expect(doc.body.textContent).not.toMatch(/Copy address/i);
    if (Template === UnderTheSameSky) {
      expect(doc.querySelector("#letter .yg-families")).toBeNull();
      expect(doc.querySelector("#letter")?.textContent).not.toMatch(
        /Meera|Vihaan/,
      );
      expect(doc.querySelector(".sky-couple")?.textContent).toMatch(
        /Meera.*Vihaan/,
      );
      expect(doc.querySelectorAll(".sky-parents")).toHaveLength(2);
      rerender(
        <Template
          embedded
          invitation={{
            ...invitation,
            weddingStory: { text: "Our first meeting", partnerTwo: "D/o Mira" },
          }}
        />,
      );
      expect(doc.querySelector("#letter")?.textContent).toContain(
        "Our first meeting",
      );
      expect(doc.querySelectorAll(".sky-parents")).toHaveLength(1);
      expect(
        doc.querySelector(".sky-partner:last-child .sky-parents")?.textContent,
      ).toBe("D/o Mira");
      rerender(
        <Template
          embedded
          invitation={{ ...invitation, weddingStory: undefined }}
        />,
      );
      expect(doc.querySelector(".sky-parents")).toBeNull();
    }
  },
);
