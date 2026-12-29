import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useGuestAlbum, photoTitles } from "./GuestAlbum";
function Fixture({ slug }: { slug: string }) {
  const album = useGuestAlbum(photoTitles(slug, ["Wedding"]));
  return (
    <>
      {album.controls}
      <output data-testid="sources">
        {album.images.map((p) => p.src).join(",")}
      </output>
      <output data-testid="active">{album.focused[0]?.src}</output>
    </>
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it.each([
  "mazha",
  "all-of-us",
  "under-the-same-sky",
  "the-long-way",
  "noor",
  "wedding-gazette",
  "contact-sheet",
  "wedding-issue",
  "after-hours",
  "temple-vows",
])("keeps separate image selections, replacements and crops for %s", (slug) => {
  let n = 0;
  const revoke = vi.fn();
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL() {
        return "blob:" + ++n;
      }
      static revokeObjectURL = revoke;
    },
  );
  const { container } = render(<Fixture slug={slug} />);
  const fields = container.querySelectorAll("input[type=file]");
  const choose = (i: number, count = 1) =>
    fireEvent.change(fields[i], {
      target: {
        files: Array.from(
          { length: count },
          () => new File(["a"], "a.png", { type: "image/png" }),
        ),
      },
    });
  choose(0);
  fireEvent.click(screen.getByText("Crop"));
  fireEvent.keyDown(screen.getByLabelText("Crop area"), {
    key: "+",
    shiftKey: true,
  });
  fireEvent.click(screen.getByText("Apply crop"));
  choose(1);
  expect(screen.getByTestId("sources")).toHaveTextContent("blob:1,blob:2");
  expect(screen.getByTestId("active")).toHaveTextContent("blob:2");
  expect(screen.getAllByText("Crop")[0]).toHaveAttribute("data-zoom", "1.25");
  expect(revoke).not.toHaveBeenCalled();
  choose(1);
  expect(revoke).toHaveBeenCalledWith("blob:2");
  expect(screen.getByTestId("sources")).toHaveTextContent("blob:1,blob:3");
  fireEvent.click(screen.getAllByRole("button", { name: /^Remove / })[1]);
  choose(1);
  expect(screen.getByTestId("sources")).toHaveTextContent("blob:1,blob:4");
  if (slug !== "under-the-same-sky") {
    choose(2);
    expect(screen.getByTestId("sources")).toHaveTextContent(
      "blob:1,blob:4,blob:5",
    );
  }
  expect(container.querySelector("input[multiple]")).toBeNull();
});
