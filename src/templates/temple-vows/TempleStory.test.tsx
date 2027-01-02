import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { templeSample } from "./content";
import { TempleFields } from "./TempleFields";
import { TempleInvitation } from "./TempleInvitation";

it("keeps the shared story and family lines without exposing legacy biographies", () => {
  const temple = {
    ...templeSample.temple,
    partnerOneBio: "Legacy first bio",
    partnerTwoBio: "Legacy second bio",
  };
  const invitation = { ...templeSample, temple };
  const form = renderToStaticMarkup(
    <TempleFields
      draft={{ temple, couple: invitation.couple }}
      onChange={() => {}}
    />,
  );
  const guest = renderToStaticMarkup(
    <TempleInvitation invitation={invitation} playIntro={false} />,
  );
  expect(form).not.toMatch(/About Aravind|About Meenakshi/);
  for (const html of [form, guest]) {
    expect(html).not.toMatch(/Legacy first bio|Legacy second bio/);
    expect(html).toContain("We first met on the steps");
  }
  expect(guest).toContain("Sundaram Illam");
  expect(guest).toContain("Jasmine House");
});
