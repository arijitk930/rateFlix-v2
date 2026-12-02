import { z } from "zod";

/** Normalize first (pasted emails often carry spaces), then validate. */
export const EmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address").max(254));

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export const UsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_PATTERN, "3–20 characters: lowercase letters, numbers and underscores");

/** bcrypt only looks at the first 72 bytes, so cap there instead of silently truncating. */
export const PasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Password is too long");

export const DisplayNameSchema = z.string().trim().min(1, "Required").max(50);

export const RegisterSchema = z.object({
  email: EmailSchema,
  username: UsernameSchema,
  displayName: DisplayNameSchema,
  password: PasswordSchema,
});
export type RegisterInput = z.input<typeof RegisterSchema>;

export const LoginSchema = z.object({
  email: EmailSchema,
  // Don't apply strength rules on login: just require something.
  password: z.string().min(1, "Required").max(200),
});
export type LoginInput = z.input<typeof LoginSchema>;

export const TokenSchema = z.object({
  token: z.string().min(20).max(200),
});

export const ForgotPasswordSchema = z.object({ email: EmailSchema });
export type ForgotPasswordInput = z.input<typeof ForgotPasswordSchema>;

export const ResetPasswordSchema = TokenSchema.extend({ password: PasswordSchema });
export type ResetPasswordInput = z.input<typeof ResetPasswordSchema>;

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Required").max(200),
  newPassword: PasswordSchema,
});
export type ChangePasswordInput = z.input<typeof ChangePasswordSchema>;

export const UsernameAvailabilityQuerySchema = z.object({ username: UsernameSchema });

/** The signed-in user, as returned by /auth/me. Includes private fields. */
export interface MeUser {
  id: string;
  email: string;
  emailVerified: boolean;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: MeUser;
}

/** Sign-up response: whether the confirmation email actually went out. */
export interface RegisterResponse extends AuthResponse {
  emailSent: boolean;
}
