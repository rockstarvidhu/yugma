import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { createPhotoboothDemo } from "./content";
import { VowInVelvetDemo } from "./VowInVelvetDemo";

it("opens directly on the photo booth without storefront navigation", () => {
  render(
    <VowInVelvetDemo sample={createPhotoboothDemo()} startEditing={false} />,
  );
  expect(screen.queryByText(/^(All templates|Personalize)$/i)).toBeNull();
  expect(
    screen.getByRole("button", { name: "Press the button" }),
  ).toBeVisible();
});
