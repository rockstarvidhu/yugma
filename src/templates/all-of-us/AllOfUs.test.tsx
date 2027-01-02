import { expect, it } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { invitationSchema } from "@/lib/invitation-schema";
import { AllOfUs } from "./AllOfUs";
import { albumDemo } from "./content";

it("shows the wedding date alone and links every celebration to its own venue", async () => {
  const invitation = invitationSchema.parse(albumDemo);
  const { container, rerender } = render(
    <AllOfUs demo embedded invitation={invitation} />,
  );
  const frame = container.querySelector("iframe")!;
  const doc = frame.contentDocument!;
  doc.open();
  doc.write('<div id="invitation"></div>');
  doc.close();
  await waitFor(() => expect(doc.readyState).toBe("complete"));
  fireEvent.load(frame);

  expect(doc.querySelector("#cover time")?.textContent).toBe(
    "14 February 2027",
  );
  expect(doc.querySelector("#cover a, .yg-address, #calendar")).toBeNull();
  expect(doc.querySelector("#cover")?.textContent).not.toMatch(
    /Kumarakom|10:00/,
  );
  expect(doc.querySelector("#place small")?.textContent).toBe(
    "The wedding venue",
  );
  expect(doc.querySelectorAll("#place a")).toHaveLength(1);
  expect(doc.querySelectorAll(".events article a")).toHaveLength(3);
  expect(doc.querySelector(".events article p")?.textContent).toBe(
    "Kumarakom Lake Resort, Kumarakom",
  );
  expect(doc.querySelector("#letter")?.textContent).not.toMatch(/[SD]\/o/);
  expect(doc.querySelector("#letter .dedication > i")?.textContent).toBe("&");

  const updated = invitationSchema.parse(albumDemo);
  const mapsUrl = "https://www.google.com/maps/search/?api=1&query=Garden";
  updated.events[1].venue = { name: "Garden", address: "Rose Road", mapsUrl };
  updated.events[1].dressCode = "Cocktail attire";
  updated.weddingStory = {
    partnerOne: "S/o Meera & Rajan",
    partnerTwo: "D/o Lakshmi & Hari",
    text: "Our story began here.",
  };
  rerender(<AllOfUs embedded invitation={updated} />);
  const evening = doc.querySelectorAll(".events article")[1];
  expect(evening.querySelector("a")?.getAttribute("href")).toBe(mapsUrl);
  expect(evening.querySelector("a")?.textContent).toMatch(/Get directions/);
  expect(evening.querySelector("p")?.textContent).toBe("Garden");
  expect(evening.textContent).not.toContain("Cocktail attire");
  expect(doc.querySelector("#place a")?.getAttribute("href")).not.toBe(mapsUrl);
  expect(
    Array.from(
      doc.querySelectorAll("#letter .partner"),
      (el) => el.textContent,
    ),
  ).toEqual(["ArjunS/o Meera & Rajan", "NilaD/o Lakshmi & Hari"]);
  expect(doc.querySelector(".yg-families")).toBeNull();
  expect(doc.querySelector(".yg-prose")?.textContent).toBe(
    "Our story began here.",
  );
  rerender(
    <AllOfUs
      embedded
      invitation={{
        ...updated,
        weddingStory: { partnerTwo: "D/o Lakshmi & Hari" },
      }}
    />,
  );
  expect(doc.querySelectorAll("#letter .partner div")).toHaveLength(1);
  expect(doc.querySelector("#letter .partner")?.textContent).toBe("Arjun");
});
