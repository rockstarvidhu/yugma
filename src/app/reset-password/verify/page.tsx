import { notFound } from "next/navigation";
import Link from "next/link";
import { AuthFrame } from "@/components/account/AuthFrame";
import { customerAccountOrigin } from "@/lib/auth/customer-accounts";
import { VerifyForm } from "./VerifyForm";
export const metadata = {
  title: "Verify your reset code",
  description: "Verify your recovery code to choose a new YUGMA password.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default function VerifyPage() {
  if (!customerAccountOrigin()) notFound();
  return (
    <AuthFrame
      title="Verify your reset code"
      intro="Enter the email address you used to request a password reset."
    >
      <VerifyForm />
      <Link className="underline justify-self-start" href="/reset-password">
        Request a new link
      </Link>
    </AuthFrame>
  );
}
