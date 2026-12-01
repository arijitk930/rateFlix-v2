import { z } from "zod";
import { DisplayNameSchema, UsernameSchema } from "./auth";

export const UpdateProfileSchema = z
  .object({
    username: UsernameSchema,
    displayName: DisplayNameSchema,
    bio: z
      .string()
      .trim()
      .max(280, "Keep it under 280 characters")
      .transform((value) => value || null)
      .nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");
export type UpdateProfileInput = z.input<typeof UpdateProfileSchema>;

export const UsernameParamSchema = z.object({ username: UsernameSchema });

export interface ProfileStats {
  ratings: number;
  reviews: number;
  followers: number;
  following: number;
}

/** Public profile, as anyone can see it at /u/:username. */
export interface PublicProfile {
  /** Whether the signed-in viewer follows this user (false when signed out or self). */
  isFollowing: boolean;
  isMe: boolean;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  joinedAt: string;
  stats: ProfileStats;
}

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
