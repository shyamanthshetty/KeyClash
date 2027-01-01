import { and, eq, lte, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getHttpDb } from "@/lib/db";
import { attempts, challenges, invitees } from "@/lib/db/schema";
import { score, type FlagReason } from "@/lib/scoring";
import { generateChallengeWords, getAttemptSeed } from "@/lib/words";

const finishAttemptSchema = z.object({
  token: z.string().min(1),
  attemptId: z.string().uuid(),
  keystrokes: z
    .array(
      z.object({
        k: z.string().min(1).max(32),
        t: z.number().finite().min(0),
      })
    )
    .max(15000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = finishAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid attempt payload" },
      { status: 400 }
    );
  }

  const { token, attemptId, keystrokes } = parsed.data;
  const db = getHttpDb();

  const [row] = await db
    .select({
      attemptId: attempts.id,
      inviteeId: attempts.inviteeId,
      attemptUserId: attempts.userId,
      inviteeUserId: invitees.userId,
      status: attempts.status,
      startedAt: attempts.startedAt,
      seed: challenges.seed,
      mode: challenges.mode,
      amount: challenges.amount,
      attemptsUsed: invitees.attemptsUsed,
      maxAttempts: challenges.maxAttempts,
    })
    .from(attempts)
    .innerJoin(invitees, eq(attempts.inviteeId, invitees.id))
    .innerJoin(challenges, eq(attempts.challengeId, challenges.id))
    .where(and(eq(attempts.id, attemptId), eq(invitees.token, token)))
    .limit(1);

  if (!row) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  if (row.status !== "started") {
    return NextResponse.json(
      { error: "Attempt has already been completed" },
      { status: 409 }
    );
  }

  const [ordinal] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(attempts)
    .where(
      and(
        eq(attempts.inviteeId, row.inviteeId),
        lte(attempts.startedAt, row.startedAt)
      )
    );
  const attemptOrdinal = Math.max(1, ordinal?.count ?? row.attemptsUsed);
  const expectedWords = generateChallengeWords(
    getAttemptSeed(row.seed, attemptOrdinal),
    row.mode,
    row.amount
  );
  const scored = score(expectedWords, keystrokes, {
    mode: row.mode,
    amount: row.amount,
  });

  const flagReasons: FlagReason[] = [...scored.flagReasons];
  const serverElapsedMs = Math.max(0, Date.now() - row.startedAt.getTime());

  // Check client keystroke span against server wall-clock elapsed time
  const clientSpanMs =
    keystrokes.length > 1
      ? keystrokes[keystrokes.length - 1].t - keystrokes[0].t
      : 0;
  if (
    clientSpanMs > serverElapsedMs + 2000 &&
    !flagReasons.includes("duration_mismatch")
  ) {
    flagReasons.push("duration_mismatch");
  }

  const flagged = flagReasons.length > 0;
  const finishedAt = new Date();
  const resolvedUserId =
    row.attemptUserId ?? row.inviteeUserId ?? (await auth())?.user?.id ?? null;

  const updated = await db
    .update(attempts)
    .set({
      status: "completed",
      finishedAt,
      wpm: scored.wpm,
      rawWpm: scored.rawWpm,
      accuracy: scored.accuracy,
      missedLetters: scored.missedLetters,
      ...(resolvedUserId ? { userId: resolvedUserId } : {}),
      flagged,
      flagReasons,
      keystrokes,
    })
    .where(and(eq(attempts.id, attemptId), eq(attempts.status, "started")))
    .returning({ id: attempts.id });

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Attempt has already been completed" },
      { status: 409 }
    );
  }

  return NextResponse.json({
    attemptId,
    wpm: scored.wpm,
    rawWpm: scored.rawWpm,
    accuracy: scored.accuracy,
    missedLetters: scored.missedLetters,
    flagged,
    flagReasons,
    attemptsRemaining: Math.max(0, row.maxAttempts - row.attemptsUsed),
    maxAttempts: row.maxAttempts,
  });
}
