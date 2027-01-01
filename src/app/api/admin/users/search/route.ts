import { ilike, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getHttpDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

export async function GET(request: Request) {
  const session = await auth();
  if (
    !session?.user?.id ||
    (session.user.role !== "admin" && session.user.role !== "superadmin")
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim();
  if (query.length < 1) {
    return NextResponse.json({ users: [] });
  }

  const pattern = `%${query}%`;
  const db = getHttpDb();
  const rows = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
    })
    .from(users)
    .where(or(ilike(users.username, pattern), ilike(users.email, pattern)))
    .limit(10);

  return NextResponse.json({ users: rows });
}
