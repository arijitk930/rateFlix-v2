import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/forms";
import { AuthHeading } from "../auth-heading";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeading title="Forgot your password?">
        Enter your email and we&apos;ll send you a link to choose a new one.
      </AuthHeading>
      <ForgotPasswordForm />
      <Link
        href="/login"
        className="text-muted-foreground hover:text-foreground mt-6 block text-sm"
      >
        Back to sign in
      </Link>
    </>
  );
}
