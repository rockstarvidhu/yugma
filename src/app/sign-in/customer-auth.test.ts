import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/auth/confirm/route";
import { signIn, signInWithGoogle } from "./actions";
import SignInPage from "./page";

const auth = vi.hoisted(() => ({
  accountOrigin: vi.fn(),
  googleOrigin: vi.fn(),
  serverClient: vi.fn(),
  startOAuth: vi.fn(),
  exchangeCode: vi.fn(),
  accountHome: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`Redirect: ${url}`);
  },
}));

vi.mock("@/lib/auth/customer-accounts", () => ({
  customerAccountOrigin: auth.accountOrigin,
  googleSignInOrigin: auth.googleOrigin,
}));

vi.mock("@/lib/auth/server", () => ({
  getServerAuth: auth.serverClient,
  getStudioUser: async () => null,
}));
vi.mock("@/lib/auth/account-return", () => ({
  defaultAccountReturn: auth.accountHome,
}));
vi.mock("@/lib/auth/client", () => ({ getSupabaseConfig: () => ({}) }));
vi.mock("@/components/account/AuthFrame", () => ({
  AuthFrame: ({ children }: { children: ReactNode }) => children,
}));

const site = "https://yugma.example";
const providerUrl = "https://project.supabase.co/auth/v1/authorize";

beforeEach(() => {
  vi.resetAllMocks();
  auth.accountOrigin.mockReturnValue(new URL(site));
  auth.googleOrigin.mockReturnValue(new URL(site));
  auth.serverClient.mockResolvedValue({
    auth: {
      signInWithOAuth: auth.startOAuth,
      exchangeCodeForSession: auth.exchangeCode,
    },
  });
  auth.startOAuth.mockResolvedValue({
    data: { url: providerUrl },
    error: null,
  });
});

describe("Customer sign-in", () => {
  it("shows Google as the only alternative to email sign-in", async () => {
    const signIn = renderToStaticMarkup(
      await SignInPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({ next: "/studio" }),
      }),
    );
    expect(signIn).toContain("Continue with Google");
    expect(signIn).not.toContain("Continue with Apple");
    expect(signIn).not.toContain("Continue with phone number");
    expect(signIn).toContain("have an account?");
    expect(signIn).toContain('href="/sign-in?next=%2Fstudio&amp;mode=signup"');

    const signUp = renderToStaticMarkup(
      await SignInPage({
        params: Promise.resolve({}),
        searchParams: Promise.resolve({ next: "/studio", mode: "signup" }),
      }),
    );
    expect(signUp).toContain("Create account");
    expect(signUp).not.toContain("Continue with Google");
  });

  it("returns to the selected design after password sign-in", async () => {
    auth.serverClient.mockResolvedValue({
      auth: {
        signInWithPassword: vi
          .fn()
          .mockResolvedValue({ data: { user: { id: "test" } }, error: null }),
      },
    });
    const form = new FormData();
    form.set("email", "sample@example.test");
    form.set("password", "fictional-password");
    form.set("next", "/create/wedding-issue");
    await expect(signIn(null, form)).rejects.toThrow(
      "Redirect: /create/wedding-issue",
    );
    expect(auth.accountHome).not.toHaveBeenCalled();
  });

  it("starts Google OAuth with PKCE and preserves the return path", async () => {
    const form = new FormData();
    form.set("next", "/templates?theme=Wedding#catalogue-results");
    await expect(signInWithGoogle(form)).rejects.toThrow(
      `Redirect: ${providerUrl}`,
    );
    expect(auth.serverClient).toHaveBeenCalledWith({ writeCookies: true });
    expect(auth.startOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: `${site}/auth/confirm?source=google&next=%2Ftemplates%3Ftheme%3DWedding%23catalogue-results`,
        skipBrowserRedirect: true,
      },
    });
  });

  it("skips OAuth when Google is disabled", async () => {
    auth.googleOrigin.mockReturnValue(null);
    const form = new FormData();
    form.set("next", "/studio");
    await expect(signInWithGoogle(form)).rejects.toThrow(
      `Redirect: /sign-in?next=%2Fstudio&google=failed`,
    );
    expect(auth.startOAuth).not.toHaveBeenCalled();
  });

  it.each(["/studio", "/create/the-long-way"])(
    "exchanges the Google callback code and returns to %s",
    async (next) => {
      auth.exchangeCode.mockResolvedValue({
        data: { user: { id: "customer-id" } },
        error: null,
      });
      await expect(
        GET(
          new Request(
            `${site}/auth/confirm?source=google&code=auth-code&next=${encodeURIComponent(next)}&sb_flow_id=flow-id`,
          ),
        ),
      ).rejects.toThrow("Redirect: " + next);
      expect(auth.exchangeCode).toHaveBeenCalledWith("auth-code", {
        flowId: "flow-id",
      });
    },
  );

  it("uses the default account destination when no return path is provided", async () => {
    auth.exchangeCode.mockResolvedValue({
      data: { user: { id: "customer-id" } },
      error: null,
    });
    auth.accountHome.mockResolvedValue("/studio");
    await expect(
      GET(new Request(`${site}/auth/confirm?source=google&code=auth-code`)),
    ).rejects.toThrow("Redirect: /studio");
    expect(auth.accountHome).toHaveBeenCalledWith(
      expect.anything(),
      "customer-id",
    );
  });

  it("keeps OAuth cancellation and email confirmation errors distinct", async () => {
    await expect(
      GET(new Request(`${site}/auth/confirm?source=google&next=%2Fcart`)),
    ).rejects.toThrow("Redirect: /sign-in?next=%2Fcart&google=failed");
    await expect(
      GET(new Request(`${site}/auth/confirm?next=%2Fcart`)),
    ).rejects.toThrow("Redirect: /sign-in?next=%2Fcart&confirmation=failed");
  });
});
