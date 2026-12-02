"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AVATAR_MAX_BYTES,
  AVATAR_MIME_TYPES,
  ChangePasswordSchema,
  DisplayNameSchema,
  UsernameSchema,
  type AuthResponse,
  type ChangePasswordInput,
  type MeUser,
} from "@rateflix/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useRef, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Field, FormError } from "@/components/form/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user/user-avatar";
import { Segmented } from "@/components/ui-extra/segmented";
import { useMe } from "@/features/auth/use-auth";
import { refreshUserCache } from "@/lib/actions";
import { api } from "@/lib/api/client";
import { ApiRequestError, fieldErrorOf } from "@/lib/api/errors";
import { qk } from "@/lib/query-keys";

export function SettingsView() {
  const { data: me } = useMe();
  if (!me) {
    return (
      <div className="space-y-6">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-48 w-full rounded-[var(--radius-2xl)]" />
        ))}
      </div>
    );
  }
  return (
    <div className="max-w-2xl space-y-6">
      <ProfileSection me={me} />
      <AccountSection me={me} />
      <PasswordSection />
      <AppearanceSection />
      <SessionsSection />
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-border bg-card/50 rounded-[var(--radius-2xl)] border p-5 md:p-7">
      <h2 className="font-display text-3xl">{title}</h2>
      {description && <p className="text-muted-foreground mt-1 text-sm">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function errorMessage(error: unknown) {
  return error instanceof ApiRequestError ? error.message : "Something went wrong. Try again.";
}

// ───────────────────────────────── Profile ─────────────────────────────────

const ProfileFormSchema = z.object({
  displayName: DisplayNameSchema,
  username: UsernameSchema,
  bio: z.string().max(280, "Keep it under 280 characters"),
});

function ProfileSection({ me }: { me: MeUser }) {
  const client = useQueryClient();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.input<typeof ProfileFormSchema>>({
    resolver: zodResolver(ProfileFormSchema),
    defaultValues: { displayName: me.displayName, username: me.username, bio: me.bio ?? "" },
  });

  const save = useMutation({
    mutationFn: async (values: z.output<typeof ProfileFormSchema>) =>
      (await api.patch<AuthResponse>("/me", values)).data,
    onSuccess: ({ user }) => {
      client.setQueryData(qk.me, user);
      form.reset({ displayName: user.displayName, username: user.username, bio: user.bio ?? "" });
      void refreshUserCache(me.username);
      if (user.username !== me.username) void refreshUserCache(user.username);
      toast.success("Profile saved");
      router.refresh();
    },
    onError: (error) => {
      const field = fieldErrorOf(error);
      if (field && ["displayName", "username", "bio"].includes(field.field)) {
        form.setError(field.field as "username", { message: field.message });
      } else setFormError(errorMessage(error));
    },
  });

  const errors = form.formState.errors;
  return (
    <Section
      title="Profile"
      description="How you appear on your profile, reviews and in people's feeds."
    >
      <AvatarEditor me={me} />
      <form
        onSubmit={form.handleSubmit((values) => {
          setFormError(null);
          save.mutate(ProfileFormSchema.parse(values));
        })}
        className="mt-6 space-y-5"
        noValidate
      >
        <FormError message={formError} />
        <Field label="Name" error={errors.displayName?.message} {...form.register("displayName")} />
        <Field
          label="Username"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.username?.message}
          hint="Changing it changes your profile link."
          {...form.register("username", { setValueAs: (v: string) => v.toLowerCase() })}
        />
        <div className="space-y-2">
          <label htmlFor="bio" className="text-sm font-medium">
            Bio
          </label>
          <Textarea
            id="bio"
            rows={3}
            className="bg-card/60 rounded-xl text-base"
            placeholder="Favourite directors, guilty pleasures, the film you rewatch every year…"
            {...form.register("bio")}
          />
          {errors.bio && <p className="text-destructive text-sm">{errors.bio.message}</p>}
        </div>
        <SaveButton pending={save.isPending} disabled={!form.formState.isDirty}>
          Save profile
        </SaveButton>
      </form>
    </Section>
  );
}

function AvatarEditor({ me }: { me: MeUser }) {
  const client = useQueryClient();
  const input = useRef<HTMLInputElement>(null);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("avatar", file);
      return (await api.post<AuthResponse>("/me/avatar", body)).data;
    },
    onSuccess: ({ user }) => {
      client.setQueryData(qk.me, user);
      void refreshUserCache(user.username);
      toast.success("Photo updated");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: async () => (await api.delete<AuthResponse>("/me/avatar")).data,
    onSuccess: ({ user }) => {
      client.setQueryData(qk.me, user);
      void refreshUserCache(user.username);
      toast.success("Photo removed");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function onPick(file: File | undefined) {
    if (!file) return;
    if (!(AVATAR_MIME_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      toast.error("That image is over 2 MB. Choose a smaller one.");
      return;
    }
    upload.mutate(file);
  }

  return (
    <div className="flex items-center gap-5">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="group relative rounded-full"
        aria-label="Change profile photo"
      >
        <UserAvatar user={me} className="size-20 text-2xl" />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          {upload.isPending ? (
            <span className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <Camera className="size-5" />
          )}
        </span>
      </button>
      <div className="space-y-1">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="border-border hover:bg-muted rounded-full border px-4 py-1.5 text-sm font-medium"
          >
            Upload photo
          </button>
          {me.avatarUrl && (
            <button
              type="button"
              onClick={() => remove.mutate()}
              className="text-muted-foreground hover:text-foreground rounded-full px-4 py-1.5 text-sm"
            >
              Remove
            </button>
          )}
        </div>
        <p className="text-muted-foreground text-xs">
          JPG, PNG or WebP, up to 2 MB. We crop it to a square around your face.
        </p>
      </div>
      <input
        ref={input}
        type="file"
        accept={AVATAR_MIME_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

// ───────────────────────────────── Account ─────────────────────────────────

function AccountSection({ me }: { me: MeUser }) {
  const resend = useMutation({
    mutationFn: () => api.post("/auth/resend-verification"),
    onSuccess: () => toast.success(`Confirmation link sent to ${me.email}`),
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Section title="Account">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-muted-foreground text-sm">Email</p>
          <p className="font-medium">{me.email}</p>
        </div>
        {me.emailVerified ? (
          <span className="bg-foreground/[0.07] rounded-full px-3 py-1 text-sm">Confirmed</span>
        ) : (
          <button
            type="button"
            onClick={() => resend.mutate()}
            disabled={resend.isPending || resend.isSuccess}
            className="border-border hover:bg-muted rounded-full border px-4 py-1.5 text-sm font-medium disabled:opacity-60"
          >
            {resend.isSuccess ? "Link sent" : "Resend confirmation link"}
          </button>
        )}
      </div>
    </Section>
  );
}

// ──────────────────────────────── Password ────────────────────────────────

function PasswordSection() {
  const client = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(ChangePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const change = useMutation({
    mutationFn: async (values: ChangePasswordInput) =>
      (await api.post<AuthResponse>("/auth/change-password", values)).data,
    onSuccess: ({ user }) => {
      client.setQueryData(qk.me, user);
      form.reset();
      toast.success("Password changed. Other devices were signed out.");
    },
    onError: (error) => {
      const field = fieldErrorOf(error);
      if (field?.field === "currentPassword")
        form.setError("currentPassword", { message: field.message });
      else setFormError(errorMessage(error));
    },
  });
  return (
    <Section title="Password" description="Changing it signs you out everywhere else.">
      <form
        onSubmit={form.handleSubmit((values) => {
          setFormError(null);
          change.mutate(values);
        })}
        className="space-y-5"
        noValidate
      >
        <FormError message={formError} />
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.currentPassword?.message}
          {...form.register("currentPassword")}
        />
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          error={form.formState.errors.newPassword?.message}
          {...form.register("newPassword")}
        />
        <SaveButton pending={change.isPending}>Change password</SaveButton>
      </form>
    </Section>
  );
}

// ─────────────────────────────── Appearance ───────────────────────────────

function AppearanceSection() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Section title="Appearance">
      <div className="flex items-center justify-between gap-4">
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          {resolvedTheme === "light" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          Theme
        </p>
        <Segmented
          label="Theme"
          value={resolvedTheme === "light" ? "light" : "dark"}
          onChange={setTheme}
          options={[
            { value: "dark", label: "Screening room" },
            { value: "light", label: "Matinee" },
          ]}
        />
      </div>
    </Section>
  );
}

// ──────────────────────────────── Sessions ────────────────────────────────

function SessionsSection() {
  const client = useQueryClient();
  const router = useRouter();
  const logoutAll = useMutation({
    mutationFn: () => api.post("/auth/logout-all"),
    onSuccess: () => {
      client.setQueryData(qk.me, null);
      client.removeQueries({ queryKey: ["me"], predicate: (q) => q.queryKey.length > 1 });
      toast.success("Signed out on every device");
      router.replace("/");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Section
      title="Sessions"
      description="Lost a device or used a shared computer? End every session at once."
    >
      <button
        type="button"
        onClick={() => logoutAll.mutate()}
        disabled={logoutAll.isPending}
        className="bg-destructive/12 text-destructive hover:bg-destructive/20 h-10 rounded-full px-5 text-sm font-semibold disabled:opacity-60"
      >
        Sign out everywhere
      </button>
    </Section>
  );
}

function SaveButton({
  pending,
  disabled,
  children,
}: {
  pending: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="bg-foreground text-background h-10 rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
    >
      {pending ? "Saving…" : children}
    </button>
  );
}
