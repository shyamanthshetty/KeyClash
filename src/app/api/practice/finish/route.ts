import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { getHttpDb } from "@/lib/db";
import { practiceRuns } from "@/lib/db/schema";
import { score } from "@/lib/scoring";
import { generateChallengeWords } from "@/lib/words";

const finishPracticeSchema = z.object({
  mode: z.enum(["time", "words"]),
  amount: z.number().int().min(1).max(600),
  seed: z.string().min(1).max(120),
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
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = finishPracticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid practice payload" },
      { status: 400 }
    );
  }

  const { mode, amount, seed, keystrokes } = parsed.data;
  const expectedWords = generateChallengeWords(seed, mode, amount);
  const scored = score(expectedWords, keystrokes, { mode, amount });

  const db = getHttpDb();
  const [inserted] = await db
    .insert(practiceRuns)
    .values({
      userId: session.user.id,
      mode,
      amount,
      seed,
      wpm: scored.wpm,
      rawWpm: scored.rawWpm,
      accuracy: scored.accuracy,
      missedLetters: scored.missedLetters,
    })
    .returning({ id: practiceRuns.id });

  return NextResponse.json(
    {
      id: inserted.id,
      wpm: scored.wpm,
      rawWpm: scored.rawWpm,
      accuracy: scored.accuracy,
      missedLetters: scored.missedLetters,
    },
    { status: 201 }
  );
}
