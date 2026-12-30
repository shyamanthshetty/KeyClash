import { eq } from "drizzle-orm";
import { getHttpDb } from "@/lib/db";
import { challenges, invitees } from "@/lib/db/schema";

export interface InviteeWithChallenge {
  inviteeId: string;
  token: string;
  displayName: string;
  nameLocked: boolean;
  attemptsUsed: number;
  challengeId: string;
  title: string;
  mode: "time" | "words";
  amount: number;
  seed: string;
  deadline: Date;
  maxAttempts: number;
  status: "active" | "closed";
}

export async function getInviteeByToken(
  token: string
): Promise<InviteeWithChallenge | null> {
  const db = getHttpDb();
  const [row] = await db
    .select({
      inviteeId: invitees.id,
      token: invitees.token,
      displayName: invitees.displayName,
      nameLocked: invitees.nameLocked,
      attemptsUsed: invitees.attemptsUsed,
      challengeId: challenges.id,
      title: challenges.title,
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

  return row ?? null;
}
