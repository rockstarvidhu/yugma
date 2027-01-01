import {
  act,
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Draft } from "@/lib/drafts/contract";
import {
  draftMediaPath,
  MAX_ORIGINAL_PHOTO_MB,
  privatePhotoReference,
} from "@/lib/media/contract";
import {
  PhotoVerificationError,
  uploadPrivatePhoto,
} from "@/lib/media/upload-client";
import { StudioEditor } from "./StudioEditor";

vi.mock("@/app/studio/actions", () => ({ signOut: vi.fn() }));
vi.mock("@/app/account/actions", () => ({ changeCart: vi.fn() }));
vi.mock("@/lib/media/upload-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/media/upload-client")>()),
  uploadPrivatePhoto: vi.fn(),
}));

const upload = vi.mocked(uploadPrivatePhoto);
const originalAsset = "a1000000-0000-4000-8000-000000000001";
const portrait = { src: privatePhotoReference(originalAsset), alt: "Couple" };
const completeAlbum = { coverImage: portrait, gallery: [portrait, portrait] };
const replacementAsset = "a1000000-0000-4000-8000-000000000002";
const privateMediaSource = (id: string) =>
  new URL(draftMediaPath(fixture.id, id), window.location.origin).href;

const fixture: Draft = {
  id: "e1000000-0000-4000-8000-000000000001",
  templateId: "e1000000-0000-4000-8000-000000000002",
  templateKey: "afterglow",
  schemaVersion: 1,
  version: 2,
  updatedAt: "2026-11-22T09:00:00Z",
  data: {
    couple: { partnerOne: "Tara", partnerTwo: "Neel" },
    timeZone: "Asia/Kolkata",
    events: [
      {
        id: "ceremony",
        title: "Wedding",
        startsAt: "2027-12-12T17:30:30.125+05:30",
        venue: {
          name: "Garden",
          address: "Kochi",
          mapsUrl: "https://maps.example.com/location",
        },
      },
      { id: "reception", title: "Reception" },
    ],
  },
};
const complete: Draft = {
  ...fixture,
  data: { ...fixture.data, events: fixture.data.events?.slice(0, 1) },
};
const response = (draft: Draft) => Response.json({ draft });
const failure = (status: number) =>
  Response.json({ error: { message: "Request failed" } }, { status });
const button = (name: string) => screen.getByRole("button", { name });
const nameField = () => screen.getByLabelText("Partner 1 name");

function edit(draft = fixture, mediaAvailable = false) {
  render(
    <StudioEditor
      initialDraft={draft}
      templateName="Afterglow"
      mediaAvailable={mediaAvailable}
    />,
  );
}

function mockLocalPhotos(decode = vi.fn().mockResolvedValue(undefined)) {
  let counter = 0;
  const createObjectURL = vi.fn(
    () => `blob:http://localhost/photo-${++counter}`,
  );
  const revokeObjectURL = vi.fn();
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    },
  );
  vi.stubGlobal(
    "Image",
    class {
      decode = decode;
      naturalWidth = 640;
      naturalHeight = 480;
    },
  );
  return { createObjectURL, revokeObjectURL };
}

function pngFile(signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) {
  // The image decoder is mocked, but the early format and dimensions check runs.
  const bytes = new Uint8Array(45);
  const view = new DataView(bytes.buffer);
  bytes.set(signature);
  view.setUint32(8, 13);
  bytes.set([73, 72, 68, 82], 12); // IHDR
  view.setUint32(16, 640);
  view.setUint32(20, 480);
  bytes.set([73, 68, 65, 84], 37); // IDAT
  const file = new File([bytes], "private-name.png", { type: "image/png" });
  // JSDOM's Blob does not implement arrayBuffer.
  Object.defineProperty(file, "arrayBuffer", {
    value: () => Promise.resolve(bytes.buffer),
  });
  return file;
}

function photoFields() {
  return within(screen.getByRole("group", { name: "Cover photo (optional)" }));
}

function chooseCover(file: File) {
  fireEvent.change(screen.getByLabelText(/(?:choose|replace) cover photo/i), {
    target: { files: [file] },
  });
}

afterEach(() => {
  cleanup();
  upload.mockReset();
  vi.unstubAllGlobals();
});

describe("Studio private cover photo", () => {
  it("saves Heaven's Petal wording, baby portrait and family photos", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    mockLocalPhotos();
    upload
      .mockResolvedValueOnce(originalAsset)
      .mockResolvedValueOnce(replacementAsset);
    const initial = { ...complete, templateKey: "baptism" };
    const request = vi.fn((_url, init) =>
      Promise.resolve(
        response({
          ...initial,
          version: initial.version + 1,
          data: JSON.parse(init.body).data,
        }),
      ),
    );
    vi.stubGlobal("fetch", request);
    render(
      <StudioEditor
        initialDraft={initial}
        templateName="Heaven's Petal"
        mediaAvailable
      />,
    );

    fireEvent.change(screen.getByLabelText("Baby name"), {
      target: { value: "Mira" },
    });
    fireEvent.click(button("Review"));
    fireEvent.click(button("Edit Invitation content"));
    fireEvent.click(screen.getByText("Customize invitation wording"));
    fireEvent.change(screen.getByLabelText("Invitation heading"), {
      target: { value: "Holy Baptism" },
    });

    fireEvent.click(button("Details"));
    fireEvent.change(screen.getByLabelText("Choose baby portrait"), {
      target: { files: [pngFile()] },
    });
    await waitFor(() =>
      expect(screen.getByLabelText("Replace baby portrait")).toBeVisible(),
    );
    fireEvent.click(button("Photos"));
    fireEvent.change(screen.getByLabelText("Choose gallery photo 1"), {
      target: { files: [pngFile()] },
    });
    await waitFor(() =>
      expect(screen.getByLabelText("Replace gallery photo 1")).toBeVisible(),
    );

    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByText("Draft saved.")).toBeVisible();
    expect(JSON.parse(request.mock.calls[0][1].body).data).toMatchObject({
      babyName: "Mira",
      baptismCopy: { heroTitle: "Holy Baptism" },
      coverImage: { src: privatePhotoReference(originalAsset) },
      gallery: [{ src: privatePhotoReference(replacementAsset) }],
    });
  });

  it("reuses the verified asset after a save failure and restores its description and crop after reload", async () => {
    const { revokeObjectURL } = mockLocalPhotos();
    upload.mockResolvedValue(originalAsset);
    let saved = complete;
    const request = vi
      .fn()
      .mockResolvedValueOnce(failure(500))
      .mockImplementation((_url, init) => {
        saved = {
          ...saved,
          version: saved.version + 1,
          data: JSON.parse(init.body).data,
        };
        return Promise.resolve(response(saved));
      });
    vi.stubGlobal("fetch", request);
    edit(saved, true);
    expect(screen.queryByText("No cover photo")).toBeNull();
    chooseCover(pngFile());
    const image = await photoFields().findByAltText("Wedding cover photograph");
    expect(image).toHaveAttribute("src", privateMediaSource(originalAsset));
    expect(image).not.toHaveAttribute("srcset");
    fireEvent.load(image);
    await waitFor(() => expect(image).toBeVisible());
    expect(screen.queryByLabelText("Photo description")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    fireEvent.click(button("Crop"));
    const area = screen.getByLabelText("Crop area");
    for (const key of ["ArrowLeft", "ArrowDown", "+"])
      fireEvent.keyDown(area, { key, shiftKey: true });
    fireEvent.click(button("Apply crop"));
    expect(image).toHaveStyle({
      objectPosition: "25% 75%",
      scale: "var(--yugma-frame-scale, 1.25)",
    });
    fireEvent.click(button("Preview invitation"));
    expect(screen.getByAltText("Wedding cover photograph")).toHaveStyle({
      objectPosition: "25% 75%",
    });
    expect(
      screen.getByRole("complementary", { name: "Demo preview" }),
    ).toBeInTheDocument();
    fireEvent.click(button("Back to editor"));
    expect(button("Preview invitation")).toHaveFocus();
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "couldn’t confirm the save",
    );
    expect(button("Crop")).toHaveAttribute("data-zoom", "1.25");
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByText("Draft saved.")).toBeVisible();
    for (const [, init] of request.mock.calls) {
      const { data } = JSON.parse(init.body);
      expect(data.coverImage).toEqual({
        src: privatePhotoReference(originalAsset),
        alt: "Wedding cover photograph",
        focalPosition: { x: 0.25, y: 0.75, zoom: 1.25 },
      });
      expect(init.body).not.toMatch(/blob:|private-name|X-Amz-/);
    }
    expect(upload).toHaveBeenCalledTimes(1);
    cleanup();
    edit(saved, true);
    expect(button("Crop")).toHaveAttribute("data-zoom", "1.25");
    expect(photoFields().getByAltText("Wedding cover photograph")).toHaveStyle({
      objectPosition: "25% 75%",
    });
    fireEvent.click(button("Crop"));
    for (const key of ["ArrowRight", "ArrowUp", "-"])
      fireEvent.keyDown(screen.getByLabelText("Crop area"), {
        key,
        shiftKey: true,
      });
    fireEvent.click(button("Apply crop"));
    expect(button("Crop")).toHaveAttribute("data-zoom", "1");
    expect(photoFields().getByAltText("Wedding cover photograph")).toHaveStyle({
      objectPosition: "50% 50%",
    });
    fireEvent.click(button("Remove cover photo"));
    expect(screen.getByLabelText("Choose cover photo")).toHaveFocus();
    expect(screen.queryByText("No cover photo")).toBeNull();
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByText("Draft saved.")).toBeVisible();
    expect(saved.data).not.toHaveProperty("coverImage");
    expect(revokeObjectURL).toHaveBeenCalledWith(
      "blob:http://localhost/photo-1",
    );
  });

  it("rejects invalid files before upload and retains the old cover through replacement retries", async () => {
    const decode = vi.fn().mockResolvedValue(undefined);
    const { createObjectURL, revokeObjectURL } = mockLocalPhotos(decode);
    upload
      .mockResolvedValueOnce(originalAsset)
      .mockRejectedValueOnce(new Error("Upload failed."))
      .mockRejectedValueOnce(
        new PhotoVerificationError("Verification failed.", replacementAsset),
      )
      .mockResolvedValueOnce(replacementAsset);
    edit(fixture, true);
    chooseCover(new File(["document"], "photo.png", { type: "text/plain" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Choose a JPEG, PNG, or WebP image.",
    );
    const tooLarge = pngFile();
    Object.defineProperty(tooLarge, "size", {
      value: MAX_ORIGINAL_PHOTO_MB * 1_000_000 + 1,
    });
    chooseCover(tooLarge);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `up to ${MAX_ORIGINAL_PHOTO_MB} MB`,
    );
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(upload).not.toHaveBeenCalled();
    chooseCover(pngFile());
    await photoFields().findByAltText("Wedding cover photograph");
    chooseCover(pngFile([0x00, 0x01]));
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t open");
    expect(decode).toHaveBeenCalledTimes(1);
    decode.mockRejectedValueOnce(new Error("Invalid image data"));
    chooseCover(pngFile());
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t open");
    expect(
      photoFields().getByAltText("Wedding cover photograph"),
    ).toHaveAttribute("src", privateMediaSource(originalAsset));
    expect(upload).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith(
      "blob:http://localhost/photo-2",
    );
    const retryFile = pngFile();
    chooseCover(retryFile);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Upload failed.",
    );
    expect(
      photoFields().getByAltText("Wedding cover photograph"),
    ).toHaveAttribute("src", privateMediaSource(originalAsset));
    fireEvent.click(button("Retry photo upload"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Verification failed.",
    );
    fireEvent.click(button("Retry photo verification"));
    await waitFor(() =>
      expect(
        photoFields().getByAltText("Wedding cover photograph"),
      ).toHaveAttribute("src", privateMediaSource(replacementAsset)),
    );
    expect(upload.mock.calls[3][1]).toBe(retryFile);
    expect(upload.mock.calls[3][4]).toBe(replacementAsset);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("cancels a pending upload, ignores late completion, and prevents duplicate submissions", async () => {
    const result = Promise.withResolvers<string>();
    const { revokeObjectURL } = mockLocalPhotos();
    upload
      .mockReturnValueOnce(result.promise)
      .mockResolvedValueOnce(replacementAsset);
    edit(fixture, true);
    chooseCover(pngFile());
    await screen.findByRole("progressbar", {
      name: "Cover photo upload progress",
    });
    expect(screen.getByAltText("Selected cover photograph")).toHaveAttribute(
      "src",
      "blob:http://localhost/photo-1",
    );
    expect(screen.getByLabelText("Choose cover photo")).toBeDisabled();
    chooseCover(pngFile());
    expect(upload).toHaveBeenCalledTimes(1);
    fireEvent.click(button("Cancel upload"));
    expect(upload.mock.calls[0][2].aborted).toBe(true);
    await act(async () => result.resolve(originalAsset));
    expect(await screen.findByText("Upload cancelled.")).toBeVisible();
    expect(screen.queryByText("No cover photo")).toBeNull();
    await waitFor(() =>
      expect(screen.getByLabelText("Choose cover photo")).toHaveFocus(),
    );
    expect(revokeObjectURL).toHaveBeenCalledWith(
      "blob:http://localhost/photo-1",
    );
    chooseCover(pngFile());
    expect(
      await photoFields().findByAltText("Wedding cover photograph"),
    ).toHaveAttribute("src", privateMediaSource(replacementAsset));
  });
});

describe("Studio draft editor", () => {
  it("blocks navigation at missing essentials but leaves maps and photos optional", () => {
    edit(
      {
        ...complete,
        data: { ...complete.data, couple: { partnerTwo: "Neel" } },
      },
      true,
    );
    expect(screen.queryByLabelText(/timezone/i)).toBeNull();
    expect(screen.queryByLabelText("All sections")).toBeNull();
    expect(nameField()).toBeRequired();
    expect(
      screen.getByLabelText("Map link", { selector: "input" }),
    ).not.toBeRequired();
    for (const action of [
      "Photos",
      "Review",
      "Continue to photos",
      "Preview invitation",
    ]) {
      fireEvent.click(button(action));
      expect(nameField()).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByText("Your wedding details")).toBeInTheDocument();
    }
    fireEvent.change(nameField(), { target: { value: "Tara" } });
    fireEvent.click(button("Review"));
    expect(button("Full preview")).toBeInTheDocument();
  });
  it("requires details for each retained ceremony before opening checkout", () => {
    edit();
    fireEvent.click(button("Review"));
    expect(screen.getAllByLabelText("Date and time")[1]).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    fireEvent.click(button("Remove ceremony 2"));
    fireEvent.click(button("Review"));
    expect(button("Full preview")).toBeInTheDocument();
  });
  it("links directly from a saved full preview to its own checkout", () => {
    edit(complete);
    fireEvent.click(button("Review"));
    fireEvent.click(button("Full preview"));
    expect(screen.getByRole("link", { name: "Purchase Now" })).toHaveAttribute(
      "href",
      "/checkout/" + complete.id,
    );
    expect(screen.queryByText("Continue to checkout")).toBeNull();
  });

  it("keeps a new Mazha wedding in place through Photos, RSVP, Music and Review", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    edit(
      {
        ...fixture,
        templateKey: "mazha",
        data: {
          ...completeAlbum,
          timeZone: "Asia/Kolkata",
          mazha: { edition: "backwaters" },
        },
      },
      true,
    );
    expect(
      screen.getByRole("heading", { name: "Your wedding details" }),
    ).toBeTruthy();
    const change = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    change("Partner 1 name", "Leela");
    change("Partner 2 name", "Ravi");
    change("Date", "2027-06-18");
    change("Time (IST)", "10:30");
    change("Venue name", "Kumarakom Lake Resort");
    change("Venue address", "Kumarakom, Kottayam, Kerala");
    for (const action of [
      "Continue to photos",
      "Next · RSVP",
      "Next · Music",
      "Review invitation",
    ])
      fireEvent.click(button(action));
    expect(screen.getByText("Kumarakom Lake Resort")).toBeTruthy();
    expect(screen.getByText("Leela & Ravi · 18 June 2027")).toBeTruthy();
    fireEvent.click(button("Edit Couple details"));
    for (const [label, value] of [
      ["Date", "2027-06-18"],
      ["Time (IST)", "10:30"],
      ["Venue name", "Kumarakom Lake Resort"],
    ])
      expect((screen.getByLabelText(label) as HTMLInputElement).value).toBe(
        value,
      );
  });
  it("loads real draft values, sends a full replacement, waits for confirmation and uses the new version", async () => {
    let finish!: (result: Response) => void;
    const request = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve;
          }),
      )
      .mockImplementationOnce(() =>
        Promise.resolve(response({ ...fixture, version: 4 })),
      );
    vi.stubGlobal("fetch", request);
    edit();
    expect(nameField()).toHaveValue("Tara");
    expect(screen.getAllByLabelText("Date and time")[0]).toHaveValue(
      "2027-12-12T17:30",
    );
    fireEvent.change(nameField(), { target: { value: "Asha" } });
    fireEvent.click(button("Remove ceremony 2"));
    fireEvent.change(screen.getByLabelText("Venue name"), {
      target: { value: "New garden" },
    });
    expect(screen.getByLabelText("Map link")).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent("Saving…");
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(screen.getByRole("status")).toHaveTextContent("Saving draft");
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    const [url, init] = request.mock.calls[0];
    const sent = JSON.parse(init.body);
    expect(url).toBe(`/api/drafts/${fixture.id}`);
    expect(init.method).toBe("PUT");
    expect(sent.expectedVersion).toBe(2);
    expect(sent.data.couple.partnerOne).toBe("Asha");
    expect(sent.data.events).toHaveLength(1);
    expect(sent.data.events[0].startsAt).toBe(
      fixture.data.events?.[0].startsAt,
    );
    expect(sent.data.events[0].venue).toEqual({
      name: "New garden",
      address: "Kochi",
    });
    finish(response({ ...fixture, version: 3, data: sent.data }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    expect(JSON.parse(request.mock.calls[1][1].body).expectedVersion).toBe(3);
  });

  it("saves incomplete data, including a newly added ceremony with a stable ID", async () => {
    const initial = { ...fixture, data: {} };
    const request = vi.fn().mockImplementation((_url, init) =>
      Promise.resolve(
        response({
          ...initial,
          version: 3,
          data: JSON.parse(init.body).data,
        }),
      ),
    );
    vi.stubGlobal("fetch", request);
    edit(initial);
    fireEvent.change(nameField(), { target: { value: "Asha" } });
    fireEvent.click(button("Add ceremony"));
    expect(screen.getByLabelText("Ceremony name")).toHaveFocus();
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    const { data } = JSON.parse(request.mock.calls[0][1].body);
    expect(data.couple).toEqual({ partnerOne: "Asha" });
    expect(data.events).toEqual([{ id: expect.any(String) }]);
    fireEvent.click(button("Preview invitation"));
    expect(screen.getByLabelText("Partner 2 name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("saves a custom Terrace event with its own local time and venue", async () => {
    const initial = { ...fixture, templateKey: "the-terrace" };
    const request = vi.fn().mockImplementation((_url, init) =>
      Promise.resolve(
        response({
          ...initial,
          version: 3,
          data: JSON.parse(init.body).data,
        }),
      ),
    );
    vi.stubGlobal("fetch", request);
    render(
      <StudioEditor initialDraft={initial} templateName="The Olive Letter" />,
    );

    fireEvent.click(button("Add event"));
    const event = within(screen.getByRole("group", { name: "Event 3" }));
    expect(event.getByLabelText("Event name")).toHaveFocus();
    const map =
      "https://www.google.com/maps/search/?api=1&query=Lotus%20Courtyard";
    for (const [label, value] of [
      ["Event name", "Sangeet"],
      ["Date and time", "2027-12-11T18:30"],
      ["Venue name", "Lotus Courtyard"],
      ["Venue address", "Fort Kochi, Kerala"],
      ["Map link", map],
    ]) {
      fireEvent.change(event.getByLabelText(label), { target: { value } });
    }
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    const { data } = JSON.parse(request.mock.calls[0][1].body);
    expect(data.events[2]).toEqual({
      id: expect.any(String),
      title: "Sangeet",
      startsAt: "2027-12-11T13:00:00.000Z",
      venue: {
        name: "Lotus Courtyard",
        address: "Fort Kochi, Kerala",
        mapsUrl: map,
      },
    });
  });

  it("requires explicit discard before loading a newer version and never retries a stale snapshot", async () => {
    const latest = {
      ...fixture,
      version: 3,
      data: {
        ...fixture.data,
        couple: { partnerOne: "Latest", partnerTwo: "Neel" },
      },
    };
    const request = vi
      .fn()
      .mockResolvedValueOnce(failure(409))
      .mockResolvedValueOnce(response(latest));
    vi.stubGlobal("fetch", request);
    edit();
    fireEvent.change(nameField(), { target: { value: "My changes" } });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "changed in another session",
    );
    expect(nameField()).toHaveValue("My changes");
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    fireEvent.click(button("Load latest saved copy"));
    expect(
      screen.getByText(
        "Loading the latest copy will discard these unsaved edits.",
      ),
    ).toBeVisible();
    fireEvent.click(button("Keep editing"));
    expect(request).toHaveBeenCalledTimes(1);
    expect(nameField()).toHaveValue("My changes");
    fireEvent.click(button("Load latest saved copy"));
    fireEvent.click(button("Discard edits and reload"));
    await waitFor(() => expect(nameField()).toHaveValue("Latest"));
    expect(request.mock.calls[1][1]).not.toHaveProperty("method");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Latest saved draft loaded",
    );
  });

  it.each([
    [500, "couldn’t confirm the save"],
    [401, "session has ended"],
    [404, "draft is unavailable"],
    [413, "draft is too large"],
  ])("reports status %i without losing input", async (status, message) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(failure(status)));
    edit();
    fireEvent.change(nameField(), { target: { value: "Unsaved" } });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(nameField()).toHaveValue("Unsaved");
    expect(screen.getByRole("status")).toHaveTextContent("Unsaved changes");
  });

  it("links client and server validation messages to their fields", async () => {
    const request = vi.fn().mockResolvedValue(
      Response.json(
        {
          error: {
            issues: [
              { path: "data.couple.partnerOne", message: "Use valid text." },
            ],
          },
        },
        { status: 400 },
      ),
    );
    vi.stubGlobal("fetch", request);
    edit();
    const map = screen.getAllByLabelText("Map link")[0];
    fireEvent.change(map, {
      target: { value: "https://user:password@maps.example.com/" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(map).toHaveAttribute("aria-invalid", "true");
    expect(map).toHaveAccessibleDescription(
      /must use HTTP\/HTTPS without credentials/,
    );
    expect(request).not.toHaveBeenCalled();
    fireEvent.change(map, { target: { value: "" } });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(nameField()).toHaveAccessibleDescription("Use valid text."),
    );
  });

  it("preserves a valid untouched hosts list when another field changes", async () => {
    const hosts = ["The families of Tara\nand Neel", "Asha"];
    const request = vi.fn().mockImplementation((_url, init) =>
      Promise.resolve(
        response({
          ...fixture,
          version: 3,
          data: JSON.parse(init.body).data,
        }),
      ),
    );
    vi.stubGlobal("fetch", request);
    edit({ ...fixture, data: { ...fixture.data, hosts } });
    fireEvent.change(nameField(), { target: { value: "Tara edited" } });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    expect(JSON.parse(request.mock.calls[0][1].body).data.hosts).toEqual(hosts);
    fireEvent.change(screen.getByLabelText("Hosts", { selector: "textarea" }), {
      target: { value: "" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(JSON.parse(request.mock.calls[1][1].body).data).not.toHaveProperty(
      "hosts",
    );
  });

  it("does not announce that all changes are saved after an unchanged draft save fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(failure(500)));
    edit();
    expect(screen.getByRole("status")).toHaveTextContent("All changes saved");
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "couldn’t confirm the save",
    );
    expect(screen.getByRole("status")).not.toHaveTextContent(
      "All changes saved",
    );
    expect(nameField()).toHaveValue("Tara");
  });

  it("blocks a partially entered native date without treating it as a cleared value", async () => {
    const request = vi
      .fn()
      .mockResolvedValue(response({ ...fixture, version: 3 }));
    vi.stubGlobal("fetch", request);
    edit();
    const date = screen.getAllByLabelText(
      "Date and time",
    )[0] as HTMLInputElement;
    fireEvent.change(date, { target: { value: "" } });
    const nativeState = { badInput: true };
    // Chromium reports an empty value with badInput=true while date parts are incomplete.
    Object.defineProperty(date, "validity", { value: nativeState });

    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Complete the ceremony date and time",
    );
    expect(date).toHaveAccessibleDescription(
      /Complete the ceremony date and time/,
    );
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(button("Preview invitation"));
    expect(date).toHaveAttribute("aria-invalid", "true");

    nativeState.badInput = false;
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    expect(
      JSON.parse(request.mock.calls[0][1].body).data.events[0],
    ).not.toHaveProperty("startsAt");
  });

  it("keeps edits and allows retry when loading a newer copy fails", async () => {
    const latest = { ...fixture, version: 3 };
    const request = vi
      .fn()
      .mockResolvedValueOnce(failure(409))
      .mockResolvedValueOnce(failure(500))
      .mockResolvedValueOnce(response(latest));
    vi.stubGlobal("fetch", request);
    edit();
    fireEvent.change(nameField(), { target: { value: "Local unsaved" } });
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "changed in another session",
    );
    fireEvent.click(button("Load latest saved copy"));
    fireEvent.click(button("Discard edits and reload"));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "couldn’t load the latest saved copy",
      ),
    );
    expect(nameField()).toHaveValue("Local unsaved");
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    fireEvent.click(button("Discard edits and reload"));
    await waitFor(() => expect(nameField()).toHaveValue("Tara"));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Latest saved draft loaded",
    );
  });

  it("previews the actual renderer with a watermark and preserves editor state on return", () => {
    edit(complete);
    fireEvent.change(nameField(), { target: { value: "Asha" } });
    fireEvent.click(button("Preview invitation"));
    expect(
      screen.getByRole("complementary", { name: "Demo preview" }),
    ).toHaveTextContent("YUGMA • DEMO");
    expect(
      within(screen.getByRole("main")).getByRole("heading", {
        name: /Asha.*Neel/,
      }),
    ).toBeVisible();
    expect(screen.queryByText(/Incomplete ceremonies are hidden/)).toBeNull();
    fireEvent.click(button("Back to editor"));
    expect(nameField()).toHaveValue("Asha");
    expect(button("Preview invitation")).toHaveFocus();
  });
});

it("saves and reloads a disabled soundtrack through the versioned draft API", async () => {
  let saved: Draft = { ...fixture, templateKey: "scribbled-with-love" };
  const fetchDraft = vi.fn((_url, init) => {
    saved = {
      ...saved,
      version: saved.version + 1,
      data: JSON.parse(init.body).data,
    };
    return Promise.resolve(response(saved));
  });
  vi.stubGlobal("fetch", fetchDraft);
  edit(saved);
  const toggle = screen.getByRole("checkbox", {
    name: "Play background music",
  });
  expect(toggle).toBeChecked();
  fireEvent.click(toggle);
  fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
  await waitFor(() => expect(saved.data.music).toEqual({ enabled: false }));
  expect(JSON.parse(fetchDraft.mock.calls[0][1].body).expectedVersion).toBe(
    fixture.version,
  );
  cleanup();
  edit(saved);
  expect(
    screen.getByRole("checkbox", { name: "Play background music" }),
  ).not.toBeChecked();
});

it.each([
  "after-hours",
  "all-of-us",
  "contact-sheet",
  "under-the-same-sky",
  "wedding-issue",
])(
  "persists added, edited, reordered and removed %s ceremonies",
  async (templateKey) => {
    const initial = { ...fixture, templateKey };
    const request = vi.fn().mockImplementation((_url, init) =>
      Promise.resolve(
        response({
          ...initial,
          version: 3,
          data: JSON.parse(init.body).data,
        }),
      ),
    );
    vi.stubGlobal("fetch", request);
    edit(initial, true);
    fireEvent.change(screen.getAllByLabelText("Ceremony name")[0], {
      target: { value: "Muhurtham" },
    });
    fireEvent.click(button("Add ceremony"));
    fireEvent.change(screen.getAllByLabelText("Ceremony name")[2], {
      target: { value: "Dinner" },
    });
    fireEvent.click(button("Move ceremony 3 up"));
    fireEvent.click(button("Remove ceremony 3"));
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Draft saved"),
    );
    const { data } = JSON.parse(request.mock.calls[0][1].body);
    expect(data.events).toMatchObject([
      { id: "ceremony", title: "Muhurtham" },
      { title: "Dinner" },
    ]);
  },
);

it("keeps a hidden venue upload private in the draft and removes it independently", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  mockLocalPhotos();
  upload.mockResolvedValueOnce(originalAsset);
  const initial = {
    ...fixture,
    templateKey: "wedding-issue",
    data: {
      ...complete.data,
      showVenueImage: false,
      gallery: [
        { src: privatePhotoReference(replacementAsset), alt: "Portrait" },
      ],
    },
  };
  const request = vi.fn((_url, init) =>
    Promise.resolve(
      response({
        ...initial,
        version: initial.version + 1,
        data: JSON.parse(init.body).data,
      }),
    ),
  );
  vi.stubGlobal("fetch", request);
  edit(initial, true);
  fireEvent.click(button("Photos"));
  const toggle = screen.getByLabelText("Show venue image");
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  fireEvent.change(screen.getByLabelText("Choose venue photo"), {
    target: { files: [pngFile()] },
  });
  await waitFor(() =>
    expect(screen.getByLabelText("Replace venue photo")).toBeVisible(),
  );
  fireEvent.click(toggle);
  fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
  expect(await screen.findByText("Draft saved.")).toBeVisible();
  expect(JSON.parse(request.mock.calls[0][1].body).data).toMatchObject({
    showVenueImage: false,
    issueVenue: { src: privatePhotoReference(originalAsset) },
    gallery: initial.data.gallery,
  });
  fireEvent.click(toggle);
  fireEvent.click(button("Remove venue photo"));
  expect(toggle).not.toBeChecked();
  fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  const data = JSON.parse(request.mock.calls[1][1].body).data;
  expect(data.issueVenue).toBeUndefined();
  expect(data.gallery).toEqual(initial.data.gallery);
});

it("autosaves edits in order without replacing typing during a slow save", async () => {
  vi.useFakeTimers();
  try {
    let finish!: (value: Response) => void;
    const request = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve;
          }),
      )
      .mockImplementationOnce((_url, init) =>
        Promise.resolve(
          response({
            ...fixture,
            version: 4,
            data: JSON.parse(init.body).data,
          }),
        ),
      );
    vi.stubGlobal("fetch", request);
    edit();
    fireEvent.change(nameField(), { target: { value: "Ar" } });
    fireEvent.change(nameField(), { target: { value: "Aria" } });
    expect(screen.getByRole("status")).toHaveTextContent("Saving…");
    await act(() => vi.advanceTimersByTimeAsync(710));
    expect(request).toHaveBeenCalledTimes(1);
    expect(nameField()).toBeEnabled();
    fireEvent.change(nameField(), { target: { value: "Aria Rose" } });
    await act(async () => {
      finish(
        response({
          ...fixture,
          version: 3,
          data: JSON.parse(request.mock.calls[0][1].body).data,
        }),
      );
    });
    expect(nameField()).toHaveValue("Aria Rose");
    await act(() => vi.advanceTimersByTimeAsync(710));
    expect(JSON.parse(request.mock.calls[1][1].body)).toMatchObject({
      expectedVersion: 3,
      data: { couple: { partnerOne: "Aria Rose" } },
    });
    expect(screen.getByRole("status")).toHaveTextContent("All changes saved");
    await act(() => vi.advanceTimersByTimeAsync(2500));
    expect(request).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
it("stops autosaving on a version conflict without losing edits", async () => {
  vi.useFakeTimers();
  try {
    const request = vi.fn().mockResolvedValue(failure(409));
    vi.stubGlobal("fetch", request);
    edit();
    fireEvent.change(nameField(), { target: { value: "Ria" } });
    await act(() => vi.advanceTimersByTimeAsync(900));
    expect(screen.getByRole("status")).toHaveTextContent("Unsaved changes");
    expect(nameField()).toHaveValue("Ria");
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(request).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

function mockPreviewBrowser() {
  class Observer {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("ResizeObserver", Observer);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
}
const activeTemplates = [
  "noor",
  "all-of-us",
  "contact-sheet",
  "after-hours",
  "the-long-way",
  "kalyani",
  "under-the-same-sky",
  "wedding-issue",
  "wedding-gazette",
  "temple-vows",
  "scribbled-with-love",
  "mazha",
  "the-terrace",
  "nayanakavya",
  "vow-in-velvet",
];
it.each(activeTemplates)(
  "keeps crop controls independent in %s",
  (templateKey) => {
    mockPreviewBrowser();
    const photo = {
      src: privatePhotoReference(originalAsset),
      alt: "Portrait",
    };
    const second = {
      src: privatePhotoReference(replacementAsset),
      alt: "Another portrait",
    };
    const data = {
      ...fixture.data,
      coverImage: photo,
      gallery: [second],
      scribbled: { photos: { galleryPortrait: photo, gallerySunset: second } },
      entreNous: { photos: { partnerOneEyes: photo, partnerTwoEyes: second } },
    };
    edit({ ...fixture, templateKey, data }, true);
    const controls = screen.getAllByRole("button", { name: "Crop" });
    expect(controls.length).toBeGreaterThanOrEqual(1);
    expect(
      document.querySelector("[data-photo-field] input[type=range]"),
    ).toBeNull();
    const selected = controls.at(-1)!;
    fireEvent.click(selected);
    fireEvent.keyDown(screen.getByLabelText("Crop area"), {
      key: "+",
      shiftKey: true,
    });
    fireEvent.click(button("Apply crop"));
    expect(selected).toHaveAttribute("data-zoom", "1.25");
    for (const other of controls.slice(0, -1))
      expect(other).toHaveAttribute("data-zoom", "1");
    fireEvent.click(selected);
    fireEvent.keyDown(screen.getByLabelText("Crop area"), {
      key: "-",
      shiftKey: true,
    });
    fireEvent.click(button("Cancel"));
    expect(selected).toHaveAttribute("data-zoom", "1.25");
    fireEvent.click(selected);
    fireEvent.click(button("Reset"));
    fireEvent.click(button("Apply crop"));
    expect(selected).toHaveAttribute("data-zoom", "1");
  },
);
it("places single uploads with the letter and venue without a gallery step", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  mockLocalPhotos();
  upload
    .mockResolvedValueOnce(originalAsset)
    .mockResolvedValueOnce(replacementAsset);
  edit({ ...fixture, templateKey: "under-the-same-sky" }, true);
  expect(screen.queryByRole("button", { name: /^Photo gallery/ })).toBeNull();
  expect(
    document.querySelector(".studio-cover-window,input[multiple]"),
  ).toBeNull();
  for (const [label, section, asset] of [
    ["Letter portrait", "content", originalAsset],
    ["Photo beside the venue", "venue", replacementAsset],
  ] as const) {
    const field = screen.getByLabelText("Choose " + label.toLowerCase());
    expect(field.closest("[data-editor-panel]")).toHaveAttribute(
      "data-editor-panel",
      section,
    );
    fireEvent.change(field, { target: { files: [pngFile()] } });
    await waitFor(() =>
      expect(screen.getByAltText(label)).toHaveAttribute(
        "src",
        privateMediaSource(asset),
      ),
    );
  }
});

it("only publishes changes on explicit save, with no second purchase", async () => {
  const initial = {
    ...fixture,
    data: { ...fixture.data, events: fixture.data.events?.slice(0, 1) },
  };
  const fetcher = vi.fn().mockResolvedValue(
    response({
      ...initial,
      version: 3,
      data: {
        ...initial.data,
        couple: { partnerOne: "Isha", partnerTwo: "Neel" },
      },
    }),
  );
  vi.stubGlobal("fetch", fetcher);
  render(
    <StudioEditor initialDraft={initial} published templateName="Afterglow" />,
  );
  fireEvent.change(nameField(), { target: { value: "Isha" } });
  expect(
    screen.getByText(/Save to update your guest link/),
  ).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(button("Save changes"));
  expect(await screen.findByText("Invitation updated.")).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledWith(
    "/api/published/" + fixture.id,
    expect.objectContaining({ method: "PUT" }),
  );
  expect(screen.getByText("Manage and share")).toHaveAttribute(
    "href",
    "/publish/" + fixture.id,
  );
  fireEvent.click(button("Preview invitation"));
  expect(screen.queryByText(/Purchase Now/i)).not.toBeInTheDocument();
});

it("guides Mazha from its three frames to RSVP, Music and Review", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  edit(
    {
      ...fixture,
      templateKey: "mazha",
      data: {
        ...complete.data,
        ...completeAlbum,
        mazha: { edition: "backwaters" },
      },
    },
    true,
  );
  fireEvent.click(button("Photos"));
  for (const label of ["first", "middle", "last"])
    expect(
      screen.getByLabelText("Replace " + label + " frame"),
    ).toBeInTheDocument();
  fireEvent.click(button("Next · RSVP"));
  expect(screen.getByText("Section 6 of 7")).toBeInTheDocument();
  const rsvp = screen.getByLabelText(/Accept RSVP responses/);
  fireEvent.click(rsvp);
  fireEvent.click(button("Next · Music"));
  expect(screen.getByText("Section 7 of 7")).toBeInTheDocument();
  expect(screen.getByLabelText("Play background music")).toBeChecked();
  expect(screen.getByLabelText(/Template music/)).toBeChecked();
  expect(button("Upload my music")).toBeEnabled();
  fireEvent.click(button("Review invitation"));
  expect(screen.getByText("Sharing preview")).toBeVisible();
  expect(screen.queryByText("Preview as a guest")).toBeNull();
  expect(screen.queryByText("Back")).toBeNull();
  expect(button("Full preview")).toBeEnabled();
  fireEvent.click(button("Edit Music"));
  fireEvent.click(button("Previous"));
  expect(rsvp).toBeChecked();
});

it("holds Review at the first missing couple frame while allowing an incomplete draft", () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  edit(
    {
      ...complete,
      templateKey: "mazha",
      data: { ...complete.data, mazha: { edition: "backwaters" } },
    },
    true,
  );
  fireEvent.click(button("Review"));
  expect(screen.getByText("Please add this photo to continue.")).toBeVisible();
  expect(screen.getByLabelText("Choose first frame")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Full preview" })).toBeNull();
});

it("adds a separate venue and artwork without moving the Mazha wedding or saving cancelled changes", async () => {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));
  const initial = {
    ...complete,
    templateKey: "mazha",
    data: { ...complete.data, mazha: { edition: "backwaters" as const } },
  };
  const request = vi.fn((_url, init) =>
    Promise.resolve(
      response({ ...initial, version: 3, data: JSON.parse(init.body).data }),
    ),
  );
  vi.stubGlobal("fetch", request);
  edit(initial, true);
  fireEvent.click(button("+ Add celebration"));
  fireEvent.click(button("Cancel"));
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(button("+ Add celebration"));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByText("Same venue as the wedding"));
  fireEvent.change(dialog.getByLabelText("Venue name"), {
    target: { value: "Lake" },
  });
  fireEvent.change(dialog.getByLabelText("Venue address"), {
    target: { value: "Kumarakom" },
  });
  fireEvent.click(dialog.getByText("Illustration · Auto (Haldi)"));
  fireEvent.click(dialog.getByText("Lamp"));
  fireEvent.submit(dialog.getByText("Cancel").closest("form")!);
  fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  const data = JSON.parse(request.mock.calls[0][1].body).data;
  fireEvent.click(button("Haldi"));
  const reopened = within(screen.getByRole("dialog"));
  expect(reopened.getByText("Illustration · Lamp")).toBeInTheDocument();
  expect(reopened.getByLabelText("Venue address")).toHaveValue("Kumarakom");
  fireEvent.click(reopened.getByRole("button", { name: "Close" }));
  expect(data.mazha.mainEventId).toBe("ceremony");
  expect(data.events).toHaveLength(2);
  expect(data.events[1]).toMatchObject({
    title: "Haldi",
    startsAt: "2027-12-12T16:00:00+05:30",
    motif: "wedding-rings",
    venue: { name: "Lake", address: "Kumarakom" },
  });
});

it("retries a disjoint change once with the fresh server version and keeps both edits", async () => {
  vi.useFakeTimers();
  try {
    const remote = {
      ...complete,
      version: 3,
      data: { ...complete.data, welcomeNote: "A greeting" },
    };
    const request = vi
      .fn()
      .mockResolvedValueOnce(failure(409))
      .mockResolvedValueOnce(response(remote))
      .mockImplementationOnce((_url, init) =>
        Promise.resolve(
          response({ ...remote, version: 4, data: JSON.parse(init.body).data }),
        ),
      );
    vi.stubGlobal("fetch", request);
    edit(complete);
    fireEvent.change(nameField(), { target: { value: "Ria" } });
    await act(() => vi.advanceTimersByTimeAsync(800));
    await act(() => vi.advanceTimersByTimeAsync(900));
    expect(request).toHaveBeenCalledTimes(3);
    expect(JSON.parse(request.mock.calls[2][1].body)).toMatchObject({
      expectedVersion: 3,
      data: { couple: { partnerOne: "Ria" }, welcomeNote: "A greeting" },
    });
    expect(screen.getByRole("status")).toHaveTextContent("All changes saved");
  } finally {
    vi.useRealTimers();
  }
});

it.each(activeTemplates)(
  "edits only the chosen celebration in the compact dialog for %s",
  async (templateKey) => {
    mockPreviewBrowser();
    const event = {
      id: "haldi",
      title: "Haldi",
      startsAt: "2027-12-11T10:30:00Z",
      endsAt: "2027-12-11T11:30:00Z",
      venue: {
        name: "Lake",
        address: "Kumarakom",
        mapsUrl: "https://maps.example.com/lake",
      },
      dressCode: "Yellow",
      description: "Family gathering",
    };
    const events = [
      ...complete.data.events!,
      event,
      ...["Tea", "Dinner", "Reception"].map((title) => ({
        ...event,
        id: title,
        title,
        venue: complete.data.events![0].venue,
      })),
    ];
    const initial = {
      ...complete,
      templateKey,
      data: {
        ...complete.data,
        events,
        ...(templateKey === "mazha" && {
          mazha: { edition: "backwaters" as const, mainEventId: "ceremony" },
        }),
      },
    };
    const request = vi.fn((_url, init) =>
      Promise.resolve(
        response({ ...initial, version: 3, data: JSON.parse(init.body).data }),
      ),
    );
    vi.stubGlobal("fetch", request);
    edit(initial);
    expect(screen.queryByText("Edit celebrations")).toBeNull();
    fireEvent.click(button("Haldi"));
    const dialog = within(
      screen.getByRole("dialog", { name: "Edit celebration" }),
    );
    expect(dialog.getByLabelText("Ceremony name")).toHaveValue("Haldi");
    expect(dialog.getByLabelText("Date")).toHaveValue("2027-12-11");
    expect(dialog.getByLabelText("Time (IST)")).toHaveValue("16:00");
    expect(
      dialog.getByLabelText("Same venue as the wedding"),
    ).not.toBeChecked();
    expect(dialog.getByLabelText("Venue name")).toHaveValue("Lake");
    expect(dialog.getByLabelText("Map link")).toHaveValue(event.venue.mapsUrl);
    expect(
      dialog.queryByText(
        /Previous|Dress code|Event end|Ceremony description|Move up|Welcome message/,
      ),
    ).toBeNull();
    fireEvent.change(dialog.getByLabelText("Ceremony name"), {
      target: { value: "Sangeet" },
    });
    fireEvent.click(dialog.getByText("Cancel"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(request).not.toHaveBeenCalled();
    fireEvent.click(button("Haldi"));
    const reopened = within(screen.getByRole("dialog"));
    expect(reopened.getByLabelText("Ceremony name")).toHaveValue("Haldi");
    fireEvent.change(reopened.getByLabelText("Ceremony name"), {
      target: { value: "Mehendi" },
    });
    fireEvent.change(reopened.getByLabelText("Time (IST)"), {
      target: { value: "17:00" },
    });
    fireEvent.click(reopened.getByText("Save changes"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button("Mehendi")).toBeInTheDocument();
    fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
    const data = JSON.parse(request.mock.calls[0][1].body).data;
    expect(data.events).toMatchObject(
      events.map((e) =>
        e.id === "haldi"
          ? {
              ...event,
              title: "Mehendi",
              startsAt: "2027-12-11T17:00:00+05:30",
              endsAt: "2027-12-11T12:30:00.000Z",
            }
          : e,
      ),
    );
  },
);

it("switches the cover venue and saves the chosen ceremony without reordering the programme", async () => {
  const initial = {
    ...fixture,
    templateKey: "all-of-us",
    data: {
      ...fixture.data,
      events: [
        ...complete.data.events!,
        {
          id: "second",
          title: "Muhurtham",
          startsAt: "2027-12-12T18:30:00+05:30",
          venue: { name: "Lotus Hall", address: "Marine Drive" },
        },
      ],
    },
  };
  const request = vi.fn((_url, init) =>
    Promise.resolve(
      response({ ...initial, version: 3, data: JSON.parse(init.body).data }),
    ),
  );
  vi.stubGlobal("fetch", request);
  edit(initial, true);
  fireEvent.change(screen.getByLabelText("Family of Tara"), {
    target: { value: "Lila & Raj" },
  });
  fireEvent.change(
    screen.getByRole("combobox", { name: /Primary wedding ceremony/ }),
    { target: { value: "second" } },
  );
  const primary = within(
    document.querySelector<HTMLElement>('[data-main-event="true"]')!,
  );
  expect(primary.getByLabelText("Venue name")).toHaveValue("Lotus Hall");
  fireEvent.change(primary.getByLabelText(/City or town/), {
    target: { value: "Kochi" },
  });
  fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  expect(JSON.parse(request.mock.calls[0][1].body).data.weddingStory).toEqual({
    partnerOne: "Lila & Raj",
  });
  expect(JSON.parse(request.mock.calls[0][1].body).data.events).toMatchObject([
    { id: "ceremony" },
    { id: "second", primary: true, venue: { city: "Kochi" } },
  ]);
});

it("saves both Mazha house names independently of the optional family lines", async () => {
  const initial = {
    ...fixture,
    templateKey: "mazha",
    data: {
      ...fixture.data,
      mazha: { edition: "backwaters" as const, countdown: false },
    },
  };
  const request = vi.fn((_url, init) =>
    Promise.resolve(
      response({ ...initial, version: 3, data: JSON.parse(init.body).data }),
    ),
  );
  vi.stubGlobal("fetch", request);
  edit(initial);
  fireEvent.click(screen.getByText("Our story and family"));
  fireEvent.change(screen.getByLabelText(/House name for Tara/), {
    target: { value: "Mullassery House" },
  });
  fireEvent.change(screen.getByLabelText(/House name for Neel/), {
    target: { value: "Nandanam" },
  });
  fireEvent.change(screen.getByLabelText("Family of Tara"), {
    target: { value: "Meera & Hari" },
  });
  fireEvent.submit(screen.getByRole("form", { name: "Invitation editor" }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  expect(JSON.parse(request.mock.calls[0][1].body).data).toMatchObject({
    mazha: {
      edition: "backwaters",
      countdown: false,
      houseNames: { partnerOne: "Mullassery House", partnerTwo: "Nandanam" },
    },
    weddingStory: { partnerOne: "Meera & Hari" },
  });
});
