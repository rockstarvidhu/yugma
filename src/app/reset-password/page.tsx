import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Container } from "@/components/ui/Container";
import {
  customerAccountOrigin,
  recoveryCookie,
} from "@/lib/auth/customer-accounts";
import { getServerAuth } from "@/lib/auth/server";
import { PasswordRecoveryForm } from "./PasswordRecoveryForm";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PasswordRecoveryPage({
  searchParams,
}: PageProps<"/reset-password">) {
  if (!customerAccountOrigin()) notFound();
  const query = await searchParams;
  const sessionId = (await cookies()).get(recoveryCookie)?.value;
  const client = sessionId && (await getServerAuth());
  const claims = client ? await client.auth.getClaims() : null;
  const recovering = Boolean(
    sessionId && claims?.data?.claims.session_id === sessionId,
  );

  return (
    <main className="yugma-brand min-h-screen bg-[#f5eada] text-forest py-12">
      <Container className="grid max-w-lg gap-6">
        <BrandLogo
          href="/"
          label="YUGMA home"
          variant="emblem"
          className="w-12"
        />
        <h1 className="font-editorial text-4xl">
          {recovering ? "Choose a new password" : "Reset your password"}
        </h1>
        {!recovering && query.link === "invalid" && (
          <p role="alert">
            This reset link couldn’t be used. Request a new link and open it in
            this browser.
          </p>
        )}
        <PasswordRecoveryForm
          key={String(recovering)}
          recovering={recovering}
        />
        <Link href="/sign-in" className="underline justify-self-start">
          Back to sign in
        </Link>
      </Container>
    </main>
  );
}
