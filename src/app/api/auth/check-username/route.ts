import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getHttpDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  RESERVED_USERNAMES,
  USERNAME_REGEX,
  normalizeUsername,
} from "@/lib/validators/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("username") ?? "";
  const username = normalizeUsername(raw);

  if (username.length < 3 || username.length > 24 || !USERNAME_REGEX.test(username)) {
    return NextResponse.json({
      available: false,
      reason: "invalid",
      message: "3–24 chars: lowercase letters, numbers, underscores.",
    });
  }

  if (RESERVED_USERNAMES.has(username)) {
    return NextResponse.json({
      available: false,
      reason: "reserved",
      message: "This username is reserved.",
    });
  }

  const db = getHttpDb();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json({
      available: false,
      reason: "taken",
      message: "Username is already taken.",
    });
  }

  return NextResponse.json({
    available: true,
    reason: "available",
    message: "Username is available.",
  });
}
