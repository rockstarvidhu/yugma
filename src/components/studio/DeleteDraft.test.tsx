import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DeleteDraft } from "./DeleteDraft";
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
function setup() {
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  render(<DeleteDraft id="sample" version={3} title="Sample wedding" />);
  const dialog = document.querySelector("dialog")!;
  dialog.showModal = () => dialog.setAttribute("open", "");
  dialog.close = () => dialog.removeAttribute("open");
  fireEvent.click(
    screen.getByRole("button", { name: "Delete draft for Sample wedding" }),
  );
  return send;
}
it("requires confirmation and refreshes only after successful removal", async () => {
  const send = setup();
  fireEvent.click(screen.getByText("Keep draft"));
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole("button", { name: "Delete draft for Sample wedding" }),
  );
  send.mockResolvedValue({ status: 204 });
  fireEvent.click(screen.getByText("Delete draft"));
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  expect(send).toHaveBeenCalledWith("/api/drafts/sample", {
    method: "DELETE",
    headers: { "If-Match": '"3"' },
    redirect: "error",
  });
});
it("keeps the draft visible after a conflict", async () => {
  const send = setup();
  send.mockResolvedValue({ status: 409 });
  fireEvent.click(screen.getByText("Delete draft"));
  expect(await screen.findByRole("alert")).toHaveTextContent("changed");
  expect(refresh).not.toHaveBeenCalled();
});
