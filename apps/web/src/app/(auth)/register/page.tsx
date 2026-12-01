import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RegisterForm } from "@/features/auth/forms";
import { AuthHeading } from "../auth-heading";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading title="Join RateFlix">
        Already have an account?{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </AuthHeading>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </>
  );
}
