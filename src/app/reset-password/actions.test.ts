import { beforeEach, it, expect, vi } from "vitest";
import { verifyRecoveryCode, sendRecoveryEmail } from "./actions";
const mocks = vi.hoisted(() => ({
  verifyOtp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  getClaims: vi.fn(),
  set: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: mocks.set }) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));
vi.mock("@/lib/auth/customer-accounts", () => ({
  customerAccountOrigin: () => new URL("https://example.test"),
  recoveryCookie: "recovery",
}));
vi.mock("@/lib/auth/server", () => ({
  getServerAuth: async () => ({ auth: mocks }),
}));
const form = () => {
  const data = new FormData();
  data.set("email", "qa+reset@example.test");
  data.set("code", "01234567");
  return data;
};
beforeEach(() => vi.resetAllMocks());
it("allows only a verified recovery session for fifteen minutes", async () => {
  mocks.verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });
  mocks.getClaims.mockResolvedValue({
    data: { claims: { session_id: "verified" } },
  });
  const data = form();
  data.set("type", "signup");
  await expect(verifyRecoveryCode(null, data)).rejects.toThrow(
    "/reset-password",
  );
  expect(mocks.verifyOtp).toHaveBeenCalledWith({
    type: "recovery",
    email: "qa+reset@example.test",
    token: "01234567",
  });
  expect(mocks.set).toHaveBeenCalledWith(
    "recovery",
    "verified",
    expect.objectContaining({
      httpOnly: true,
      maxAge: 900,
      path: "/reset-password",
      sameSite: "lax",
    }),
  );
});
it("rejects malformed and used codes without trusting an existing session", async () => {
  const data = form();
  data.set("code", "x");
  await verifyRecoveryCode(null, data);
  expect(mocks.verifyOtp).not.toHaveBeenCalled();
  mocks.verifyOtp.mockResolvedValue({
    data: { session: null },
    error: { status: 403 },
  });
  await verifyRecoveryCode(null, form());
  expect(mocks.getClaims).not.toHaveBeenCalled();
  expect(mocks.set).not.toHaveBeenCalled();
});
it("does not claim a rate-limited request was sent", async () => {
  mocks.resetPasswordForEmail.mockResolvedValue({ error: { status: 429 } });
  expect((await sendRecoveryEmail(null, form()))?.message).toMatch(/Too many/);
});
