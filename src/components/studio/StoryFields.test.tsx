import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { StoryFields } from "./StoryFields";
afterEach(cleanup);
it.each([
  "all-of-us",
  "the-long-way",
  "nayanakavya",
  "temple-vows",
  "wedding-gazette",
  "vow-in-velvet",
  "contact-sheet",
  "noor",
  "under-the-same-sky",
  "the-terrace",
  "kalyani",
  "mazha",
])(
  "preserves existing family text and handles optional prefixes in %s",
  (template) => {
    const onChange = vi.fn();
    const value = {
      partnerOne: "Asha & Hari",
      partnerTwo: "S/o Kiran",
      text: "Our day",
    };
    render(
      <StoryFields
        template={template}
        couple={{ partnerOne: "Ira", partnerTwo: "Dev" }}
        value={value}
        onChange={onChange}
      />,
    );
    fireEvent.click(
      screen.getByText(
        template === "all-of-us" ||
          template === "the-long-way" ||
          template === "vow-in-velvet" ||
          template === "noor" ||
          template === "the-terrace" ||
          template === "under-the-same-sky" ||
          template === "mazha"
          ? "Our story and family"
          : "Parents and family",
      ),
    );
    expect(screen.getByLabelText("Family of Dev")).toHaveValue("Kiran");
    if (
      [
        "temple-vows",
        "wedding-gazette",
        "vow-in-velvet",
        "contact-sheet",
        "nayanakavya",
        "kalyani",
        "the-terrace",
      ].includes(template)
    ) {
      const field = screen.getByLabelText("Family of Dev");
      expect(field.tagName).toBe("TEXTAREA");
      fireEvent.change(field, {
        target: { value: "Kiran & Ravi\nLotus House, Kochi" },
      });
      expect(onChange).toHaveBeenLastCalledWith({
        ...value,
        partnerTwo: "S/o Kiran & Ravi\nLotus House, Kochi",
      });
    }
    fireEvent.change(screen.getByLabelText("Prefix for Ira"), {
      target: { value: "D/o" },
    });
    expect(onChange).toHaveBeenCalledWith({
      ...value,
      partnerOne: "D/o Asha & Hari",
    });
    fireEvent.change(screen.getByLabelText("Family of Dev"), {
      target: { value: "" },
    });
    expect(onChange).toHaveBeenLastCalledWith({ ...value, partnerTwo: "" });
  },
);
it("keeps the plain family fields for After Hours", () => {
  render(<StoryFields template="after-hours" couple={{}} onChange={vi.fn()} />);
  expect(screen.queryByLabelText(/Prefix for/)).toBeNull();
});
