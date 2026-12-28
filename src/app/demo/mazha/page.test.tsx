import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import MazhaDemoPage from "./page";

it("binds the public demo to the Mazhathullikal clip", () => {
  const soundtrack = MazhaDemoPage().props.gestureSoundtrack;
  expect(soundtrack).toBe("/media/soundtracks/mazhathullikal.mp3");
  expect(existsSync(join(process.cwd(), "public", soundtrack))).toBe(true);
});
