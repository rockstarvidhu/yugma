import { cleanup, render, fireEvent, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { StoryFields } from "./StoryFields";
afterEach(cleanup);
it.each(["nayanakavya", "temple-vows", "contact-sheet"])(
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
    fireEvent.click(screen.getByText("Parents and family"));
    expect(screen.getByLabelText("Family of Dev")).toHaveValue("Kiran");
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
it("does not add relationship controls to Mazha", () => {
  render(<StoryFields template="mazha" couple={{}} onChange={vi.fn()} />);
  expect(screen.queryByLabelText(/Prefix for/)).toBeNull();
});
