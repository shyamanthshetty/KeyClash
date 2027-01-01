"use server";

import bcrypt from "bcryptjs";
import { eq, or } from "drizzle-orm";
import { getHttpDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { signupSchema } from "@/lib/validators/auth";

export interface SignupActionResult {
  ok: boolean;
  error?: string;
  email?: string;
}

export async function signupAction(input: {
  email: string;
  username: string;
  password: string;
}): Promise<SignupActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message ?? "Invalid signup details.",
    };
  }

  const { email, username, password } = parsed.data;
  const db = getHttpDb();

  const existing = await db
    .select({ id: users.id, email: users.email, username: users.username })
    .from(users)
    .where(or(eq(users.email, email), eq(users.username, username)))
    .limit(2);

  for (const row of existing) {
    if (row.email === email) {
      return { ok: false, error: "An account with this email already exists." };
    }
    if (row.username === username) {
      return { ok: false, error: "This username is already taken." };
    }
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    await db.insert(users).values({
      email,
      username,
      passwordHash,
      role: "contestant",
    });
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "23505") {
      return {
        ok: false,
        error: "Email or username is already registered.",
      };
    }
    return { ok: false, error: "Unable to create account right now." };
  }

  return { ok: true, email };
}
