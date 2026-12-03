import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

vi.mock("next/font/google", () => ({
  Cormorant_Garamond: () => ({ variable: "mock-cormorant" }),
  Mrs_Saint_Delafield: () => ({ variable: "mock-terrace-script" }),
  Pinyon_Script: () => ({ variable: "mock-pinyon" }),
}));
