import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/features/auth/forms";
import { AuthHeading } from "../auth-heading";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Choose a new password">
        You&apos;ll be signed out on every device once it&apos;s changed.
      </AuthHeading>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
