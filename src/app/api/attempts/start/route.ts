import { and, eq, lt, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getDb } from "@/lib/db";
import { attempts, challenges, invitees } from "@/lib/db/schema";
import { getAttemptSeed } from "@/lib/words";

const startAttemptSchema = z.object({
  token: z.string().min(1),
  displayName: z.string().trim().min(1).max(60).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = startAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request parameters" },
      { status: 400 }
    );
  }

  const { token, displayName } = parsed.data;
  const session = await auth();
  const sessionUserId = session?.user?.id ?? null;
  const db = getDb();

  const result = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        inviteeId: invitees.id,
        inviteeUserId: invitees.userId,
        nameLocked: invitees.nameLocked,
        challengeId: challenges.id,
        mode: challenges.mode,
        amount: challenges.amount,
        seed: challenges.seed,
        deadline: challenges.deadline,
        maxAttempts: challenges.maxAttempts,
        status: challenges.status,
      })
      .from(invitees)
      .innerJoin(challenges, eq(invitees.challengeId, challenges.id))
      .where(eq(invitees.token, token))
      .limit(1);

    if (!row) {
      return { ok: false as const, status: 404, error: "Invalid invite link" };
    }

    if (row.status === "closed") {
      return { ok: false as const, status: 403, error: "This challenge is closed" };
    }

    if (row.deadline.getTime() <= Date.now()) {
      return {
        ok: false as const,
        status: 403,
        error: "This challenge deadline has passed",
      };
    }

    // Atomic conditional increment: prevents race conditions under parallel requests
    const resolvedUserId = row.inviteeUserId ?? sessionUserId;
    const updated = await tx
      .update(invitees)
      .set({
        attemptsUsed: sql`${invitees.attemptsUsed} + 1`,
        nameLocked: true,
        ...(displayName && !row.nameLocked ? { displayName } : {}),
        ...(sessionUserId && !row.inviteeUserId ? { userId: sessionUserId } : {}),
      })
      .where(
        and(
          eq(invitees.id, row.inviteeId),
          lt(invitees.attemptsUsed, row.maxAttempts)
        )
      )
      .returning({ id: invitees.id, attemptsUsed: invitees.attemptsUsed });

    if (updated.length === 0) {
      return {
        ok: false as const,
        status: 409,
        error: "No attempts remaining",
      };
    }

    const [attempt] = await tx
      .insert(attempts)
      .values({
        inviteeId: row.inviteeId,
        challengeId: row.challengeId,
        userId: resolvedUserId,
        status: "started",
        startedAt: new Date(),
      })
      .returning({ id: attempts.id });

    return {
      ok: true as const,
      attemptId: attempt.id,
      seed: getAttemptSeed(row.seed, updated[0].attemptsUsed),
      mode: row.mode,
      amount: row.amount,
      attemptsUsed: updated[0].attemptsUsed,
    };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json(
    {
      attemptId: result.attemptId,
      seed: result.seed,
      mode: result.mode,
      amount: result.amount,
      attemptsUsed: result.attemptsUsed,
    },
    { status: 201 }
  );
}
