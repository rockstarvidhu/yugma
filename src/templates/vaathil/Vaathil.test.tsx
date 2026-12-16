import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import {
  invitationDraftSchema,
  invitationSchemaForTemplate,
  VAATHIL_ID,
  vaathilInvitationSchema,
} from "@/lib/invitation-schema";
import {
  catalogueDefaults,
  catalogueItems,
  filterCatalogue,
  personaliseHref,
} from "@/components/storefront/v4-catalogue";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { draftMediaPath, privatePhotoReference } from "@/lib/media/contract";
import {
  prepareStudioPreview,
  readEditorSnapshot,
} from "@/lib/studio/draft-fields";
import { vaathilDraftDefaults, vaathilSample } from "./content";

vi.mock("@/lib/mazha-preview", () => ({ studioTemplateVisible: () => true }));

afterEach(cleanup);

const draft = "10000000-0000-4000-8000-000000000001";
const asset = "20000000-0000-4000-8000-000000000002";

describe("Vaathil lifecycle and Studio", () => {
  it("lists the housewarming design with a Studio entry only when eligible and no invented price", () => {
    const items = catalogueItems(getStorefrontCatalogue(), {}, [VAATHIL_ID], {
      showLaunchPrices: true,
    });
    const [vaathil] = filterCatalogue(items, {
      ...catalogueDefaults,
      theme: "Housewarming",
    });
    expect(vaathil.templateId).toBe(VAATHIL_ID);
    expect(vaathil.demoUrl).toBe("/demo/vaathil");
    expect(vaathil.amount).toBeUndefined();
    expect(personaliseHref(vaathil, true)).toBe("/create/vaathil");
    expect(
      personaliseHref({ ...vaathil, studio: false }, true),
    ).toBeUndefined();
  });

  it("saves incomplete drafts and requires a host and an actual local date to preview or publish", () => {
    expect(invitationDraftSchema.safeParse(vaathilDraftDefaults).success).toBe(
      true,
    );
    expect(
      prepareStudioPreview(vaathilDraftDefaults, VAATHIL_ID).invitation,
    ).toBeUndefined();
    const { snapshot } = readEditorSnapshot(
      {
        ...vaathilDraftDefaults,
        hosts: ["One Host"],
        vaathil: { title: "  ", photoFit: "cover" },
      },
      { housewarming: "2027-02-07T12:00" },
    );
    const restored = invitationDraftSchema.parse(
      JSON.parse(JSON.stringify(snapshot)),
    );
    const preview = prepareStudioPreview(restored, VAATHIL_ID).invitation;
    expect(preview).toMatchObject({
      hosts: ["One Host"],
      vaathil: { photoFit: "cover" },
      events: [{ startsAt: "2027-02-07T06:30:00.000Z" }],
    });
    expect(
      invitationSchemaForTemplate(VAATHIL_ID).safeParse(restored).success,
    ).toBe(true);
    expect(
      invitationSchemaForTemplate("noor").safeParse(restored).success,
    ).toBe(false);
    expect(
      vaathilInvitationSchema.safeParse({ ...vaathilSample, hosts: [] })
        .success,
    ).toBe(false);
  });

  it("rejects unsafe map URLs and invalid focal points", () => {
    expect(
      invitationDraftSchema.safeParse({
        ...vaathilDraftDefaults,
        events: [
          {
            id: "housewarming",
            venue: { mapsUrl: "https://name:pass@maps.google.com" },
          },
        ],
      }).success,
    ).toBe(false);
    expect(
      invitationDraftSchema.safeParse({
        coverImage: {
          src: privatePhotoReference(asset),
          alt: "House",
          focalPosition: { x: 1.5, y: 0.5 },
        },
      }).success,
    ).toBe(false);
  });
});

describe("Vaathil renderer", () => {
  it("uses valid public directions or an encoded address, and omits optional venue and RSVP UI", () => {
    const view = render(
      <InvitationRenderer templateId={VAATHIL_ID} invitation={vaathilSample} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Housewarming Celebration",
    );
    expect(screen.getByText("Asia/Kolkata")).toBeVisible();
    const link = screen.getByRole("link", { name: "Open in Maps" });
    expect(
      new URL((link as HTMLAnchorElement).href).searchParams.get("query"),
    ).toBe("Kochi, Kerala");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    view.rerender(
      <InvitationRenderer
        templateId={VAATHIL_ID}
        invitation={{
          ...vaathilSample,
          rsvp: { enabled: false },
          events: [
            { id: "housewarming", startsAt: vaathilSample.events[0].startsAt },
          ],
        }}
      />,
    );
    expect(
      screen.queryByRole("heading", { name: "Find Your Way to Us" }),
    ).toBeNull();
    expect(screen.queryByText("RSVP", { exact: true })).toBeNull();
    expect(screen.getByText(vaathilSample.closingNote!)).toBeVisible();
  });

  it("uses a draft-scoped photo path, supports focal cropping, and preserves copy after image failure", () => {
    const invitation = {
      ...vaathilSample,
      coverImage: {
        src: privatePhotoReference(asset),
        alt: "House photo",
        focalPosition: { x: 0.2, y: 0.75 },
      },
      vaathil: { ...vaathilSample.vaathil, photoFit: "cover" as const },
    };
    const view = render(
      <InvitationRenderer
        templateId={VAATHIL_ID}
        invitation={invitation}
        privateDraftId={draft}
      />,
    );
    const photo = screen.getByRole("img", { name: "House photo" });
    expect(photo).toHaveAttribute("src", draftMediaPath(draft, asset));
    expect(photo).toHaveStyle({
      objectFit: "cover",
      objectPosition: "20% 75%",
    });
    fireEvent.error(photo);
    expect(screen.getByText("House photograph unavailable")).toBeVisible();
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
    view.rerender(
      <InvitationRenderer templateId={VAATHIL_ID} invitation={invitation} />,
    );
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("rehearses a response locally without submitting guest data", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    try {
      render(
        <InvitationRenderer
          templateId={VAATHIL_ID}
          invitation={vaathilSample}
        />,
      );
      fireEvent.click(screen.getByText("RSVP", { exact: true }));
      fireEvent.click(screen.getByLabelText("Regretfully, I can’t make it"));
      fireEvent.change(screen.getByLabelText("Your name"), {
        target: { value: "Sample guest" },
      });
      fireEvent.submit(screen.getByLabelText("Your name").closest("form")!);
      expect(screen.getByRole("status")).toHaveTextContent("not sent or saved");
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
