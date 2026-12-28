import { noorDraftDefaults } from "@/templates/noor/content";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CreateInvitation } from "./CreateInvitation";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  router.replace.mockClear();
});

describe("CreateInvitation", () => {
  it("locks repeated submits and opens the server-returned draft only once", async () => {
    let resolve!: (response: Response) => void;
    const request = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((done) => {
          resolve = done;
        }),
    );
    vi.stubGlobal("fetch", request);
    const view = render(<CreateInvitation templateKey="noor" />);
    view.rerender(<CreateInvitation templateKey="noor" />);
    expect(screen.queryByText("Create private draft")).toBeNull();
    expect(view.container).toBeEmptyDOMElement();
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      "/api/drafts",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          templateKey: "noor",
          schemaVersion: 1,
          data: noorDraftDefaults,
        }),
      }),
    );

    const id = "e1000000-0000-4000-8000-000000000001";
    resolve(
      Response.json(
        {
          draft: {
            id,
            templateId: id,
            templateKey: "noor",
            schemaVersion: 1,
            version: 1,
            updatedAt: "2026-11-22T09:00:00Z",
            data: {},
          },
        },
        { status: 201 },
      ),
    );
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(`/studio/${id}`),
    );
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("preserves the creation destination when sign-in expires", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({}, { status: 401 })),
    );
    render(<CreateInvitation templateKey="noor" />);

    expect(
      await screen.findByRole("link", { name: "Sign in again" }),
    ).toHaveAttribute("href", "/sign-in?next=%2Fcreate%2Fnoor");
    expect(router.replace).not.toHaveBeenCalled();
  });
});
