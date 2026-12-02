"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ForgotPasswordSchema,
  LoginSchema,
  PasswordSchema,
  RegisterSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
} from "@rateflix/shared";
import { useQuery } from "@tanstack/react-query";
import { Check, Eye, EyeOff, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  useForm,
  useWatch,
  type FieldValues,
  type Path,
  type UseFormSetError,
} from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field, FormError, SubmitButton } from "@/components/form/field";
import { api } from "@/lib/api/client";
import { ApiRequestError, fieldErrorOf } from "@/lib/api/errors";
import { useLogin, useRegister } from "./use-auth";

/** Only allow same-site relative redirects (no "//evil.com"). */
function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

/** Put an API error on its field if it names one, else return it for the form banner. */
function applyServerError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: string[],
) {
  const fieldError = fieldErrorOf(error);
  if (fieldError && fields.includes(fieldError.field)) {
    setError(fieldError.field as Path<T>, { message: fieldError.message });
    return null;
  }
  return error instanceof ApiRequestError ? error.message : "Something went wrong. Try again.";
}

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
    >
      {shown ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
      {shown ? "Hide" : "Show"}
    </button>
  );
}

// ─────────────────────────────── Login ───────────────────────────────

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    login.mutate(values, {
      onSuccess: ({ user }) => {
        toast.success(`Welcome back, ${user.displayName}`);
        router.replace(next);
        router.refresh();
      },
      onError: (error) =>
        setFormError(applyServerError(error, form.setError, ["email", "password"])),
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormError message={formError} />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        autoFocus
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <Field
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        error={form.formState.errors.password?.message}
        trailing={
          <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
        }
        {...form.register("password")}
      />
      <div className="flex justify-end">
        <Link
          href="/forgot-password"
          className="text-muted-foreground hover:text-foreground text-sm"
        >
          Forgot password?
        </Link>
      </div>
      <SubmitButton pending={login.isPending}>Sign in</SubmitButton>
    </form>
  );
}

// ────────────────────────────── Register ──────────────────────────────

function useUsernameAvailability(username: string) {
  const [debounced, setDebounced] = useState(username);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(username), 350);
    return () => clearTimeout(id);
  }, [username]);
  const valid = /^[a-z0-9_]{3,20}$/.test(debounced);
  return useQuery({
    queryKey: ["username-available", debounced],
    queryFn: async () =>
      (
        await api.get<{ available: boolean }>("/auth/username-available", {
          params: { username: debounced },
        })
      ).data.available,
    enabled: valid,
    staleTime: 30_000,
  });
}

export function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const registerUser = useRegister();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<RegisterInput>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: { email: "", username: "", displayName: "", password: "" },
  });
  const username = (useWatch({ control: form.control, name: "username" }) ?? "").toLowerCase();
  const availability = useUsernameAvailability(username);

  const usernameHint =
    username.length < 3 ? (
      "Your profile lives at rateflix/u/your-name."
    ) : availability.isFetching ? (
      <span className="inline-flex items-center gap-1.5">
        <Loader2 className="size-3.5 animate-spin" /> Checking…
      </span>
    ) : availability.data === true ? (
      <span className="inline-flex items-center gap-1.5 text-[var(--score-8)]">
        <Check className="size-3.5" /> @{username} is free
      </span>
    ) : availability.data === false ? (
      <span className="text-destructive inline-flex items-center gap-1.5">
        <X className="size-3.5" /> @{username} is taken
      </span>
    ) : undefined;

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    registerUser.mutate(values, {
      onSuccess: ({ user, emailSent }) => {
        // Only promise an email that was really sent. Confirming is optional anyway.
        toast.success(
          `Welcome to RateFlix, ${user.displayName}`,
          emailSent ? { description: `We sent a confirmation link to ${user.email}.` } : undefined,
        );
        router.replace(next === "/" ? `/u/${user.username}` : next);
        router.refresh();
      },
      onError: (error) =>
        setFormError(
          applyServerError(error, form.setError, ["email", "username", "displayName", "password"]),
        ),
    });
  });

  const errors = form.formState.errors;
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormError message={formError} />
      <Field
        label="Name"
        autoComplete="name"
        autoFocus
        error={errors.displayName?.message}
        {...form.register("displayName")}
      />
      <Field
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.username?.message}
        hint={usernameHint}
        {...form.register("username", { setValueAs: (v: string) => v.toLowerCase() })}
      />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <Field
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        error={errors.password?.message}
        hint="At least 8 characters."
        trailing={
          <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
        }
        {...form.register("password")}
      />
      <SubmitButton pending={registerUser.isPending}>Create account</SubmitButton>
    </form>
  );
}

// ─────────────────────────── Password reset ───────────────────────────

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(ForgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await api.post("/auth/forgot-password", { email });
      setSentTo(email);
    } catch (error) {
      setFormError(
        error instanceof ApiRequestError ? error.message : "Something went wrong. Try again.",
      );
    }
  });

  if (sentTo) {
    return (
      <div className="border-border bg-card/60 space-y-3 rounded-2xl border p-5">
        <p className="font-medium">Check your inbox</p>
        <p className="text-muted-foreground text-sm">
          If an account exists for {sentTo}, a reset link is on its way. It works for one hour.
        </p>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormError message={formError} />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        autoFocus
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      <SubmitButton pending={form.formState.isSubmitting}>Send reset link</SubmitButton>
    </form>
  );
}

const NewPasswordSchema = z
  .object({ password: PasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.input<typeof NewPasswordSchema>>({
    resolver: zodResolver(NewPasswordSchema),
    defaultValues: { password: "", confirm: "" },
  });

  if (!token) {
    return (
      <FormError message="This reset link is incomplete. Request a new one from the sign-in page." />
    );
  }

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setFormError(null);
    try {
      await api.post("/auth/reset-password", { token, password });
      toast.success("Password changed. Sign in with your new password.");
      router.replace("/login");
    } catch (error) {
      setFormError(
        error instanceof ApiRequestError ? error.message : "Something went wrong. Try again.",
      );
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FormError message={formError} />
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        autoFocus
        error={form.formState.errors.password?.message}
        {...form.register("password")}
      />
      <Field
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        error={form.formState.errors.confirm?.message}
        {...form.register("confirm")}
      />
      <SubmitButton pending={form.formState.isSubmitting}>Set new password</SubmitButton>
    </form>
  );
}
