import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading } from "../auth-heading";
import { VerifyEmail } from "./verify-email";

export const metadata: Metadata = { title: "Confirm your email" };

export default function VerifyEmailPage() {
  return (
    <>
      <AuthHeading title="Confirm your email" />
      <Suspense>
        <VerifyEmail />
      </Suspense>
    </>
  );
}
