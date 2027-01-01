import { z } from "zod";

export const RESERVED_USERNAMES = new Set([
  "admin",
  "superadmin",
  "root",
  "system",
  "keyclash",
  "api",
  "login",
  "signup",
  "dashboard",
  "practice",
  "c",
  "support",
  "moderator",
  "staff",
]);

export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .refine((val) => val.length >= 3 && val.length <= 24, {
    message: "Username must be 3 to 24 characters.",
  })
  .refine((val) => USERNAME_REGEX.test(val), {
    message: "Use lowercase letters, numbers, or underscores only.",
  })
  .refine((val) => !RESERVED_USERNAMES.has(val), {
    message: "This username is reserved.",
  });

export const signupSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  username: usernameSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be 128 characters or fewer."),
});
