import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getHttpDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getHttpDb();
    await db.execute(sql`SELECT 1`);
    return NextResponse.json({
      ok: true,
      service: "keyclash",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database connection failed";
    return NextResponse.json(
      {
        ok: false,
        service: "keyclash",
        database: "disconnected",
        error: message,
      },
      { status: 503 }
    );
  }
}
