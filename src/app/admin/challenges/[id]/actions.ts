"use server";

import crypto from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { attempts, auditLogs, challenges, invitees, users } from "@/lib/db/schema";

export interface AddInviteesState {
  error?: string;
  addedCount?: number;
}

export interface ExtendDeadlineState {
  error?: string;
  success?: boolean;
}

export async function addInviteesAction(
  challengeId: string,
  _prevState: AddInviteesState,
  formData: FormData
): Promise<AddInviteesState> {
  await requireAdmin();

  const rawNames = String(formData.get("names") ?? "");
  const names = rawNames
    .split(/[\r\n,]+/)
    .map((n) => n.trim())
    .filter((n) => n.length > 0);

  const rawTaggedIds = String(formData.get("taggedUserIds") ?? "");
  const taggedUserIds = Array.from(
    new Set(
      rawTaggedIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0)
    )
  );

  if (names.length === 0 && taggedUserIds.length === 0) {
    return { error: "Enter at least one invitee name or tag a registered user." };
  }
  if (names.length + taggedUserIds.length > 50) {
    return { error: "You can add up to 50 invitees at a time." };
  }
  if (names.some((n) => n.length > 60)) {
    return { error: "Each invitee name must be 60 characters or fewer." };
  }

  const db = getDb();
  const [challenge] = await db
    .select({ id: challenges.id })
    .from(challenges)
    .where(eq(challenges.id, challengeId))
    .limit(1);

  if (!challenge) {
    return { error: "Challenge not found." };
  }

  const taggedUsers =
    taggedUserIds.length > 0
      ? await db
          .select({
            id: users.id,
            username: users.username,
            email: users.email,
          })
          .from(users)
          .where(inArray(users.id, taggedUserIds))
      : [];

  const rowsToInsert = [
    ...taggedUsers.map((u) => ({
      challengeId,
      userId: u.id,
      token: crypto.randomBytes(16).toString("hex"),
      displayName: u.username ? `@${u.username}` : u.email,
      nameLocked: true,
    })),
    ...names.map((displayName) => ({
      challengeId,
      token: crypto.randomBytes(16).toString("hex"),
      displayName,
    })),
  ];

  if (rowsToInsert.length === 0) {
    return { error: "No valid invitees or tagged users found." };
  }

  await db.insert(invitees).values(rowsToInsert);

  revalidatePath(`/admin/challenges/${challengeId}`);
  return { addedCount: rowsToInsert.length };
}

export async function toggleChallengeStatusAction(
  challengeId: string,
  nextStatus: "active" | "closed"
): Promise<void> {
  const admin = await requireAdmin();
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx
      .update(challenges)
      .set({ status: nextStatus })
      .where(eq(challenges.id, challengeId));

    await tx.insert(auditLogs).values({
      adminId: admin.id,
      challengeId,
      action: nextStatus === "closed" ? "close_challenge" : "reopen_challenge",
      metadata: { nextStatus },
    });
  });

  revalidatePath(`/admin/challenges/${challengeId}`);
  revalidatePath("/admin");
}

export async function extendDeadlineAction(
  challengeId: string,
  _prevState: ExtendDeadlineState,
  formData: FormData
): Promise<ExtendDeadlineState> {
  const admin = await requireAdmin();
  const rawDeadline = String(formData.get("deadline") ?? "");
  const nextDeadline = new Date(rawDeadline);

  if (!rawDeadline || Number.isNaN(nextDeadline.getTime())) {
    return { error: "Please provide a valid deadline." };
  }
  if (nextDeadline.getTime() <= Date.now()) {
    return { error: "New deadline must be in the future." };
  }

  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(challenges)
      .set({ deadline: nextDeadline })
      .where(eq(challenges.id, challengeId));

    await tx.insert(auditLogs).values({
      adminId: admin.id,
      challengeId,
      action: "extend_deadline",
      metadata: { deadline: nextDeadline.toISOString() },
    });
  });

  revalidatePath(`/admin/challenges/${challengeId}`);
  revalidatePath("/admin");
  return { success: true };
}

export async function resetInviteeAttemptsAction(
  challengeId: string,
  inviteeId: string
): Promise<void> {
  const admin = await requireAdmin();
  const db = getDb();

  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ attemptsUsed: invitees.attemptsUsed, displayName: invitees.displayName })
      .from(invitees)
      .where(and(eq(invitees.id, inviteeId), eq(invitees.challengeId, challengeId)))
      .limit(1);

    if (!existing) return;

    await tx
      .update(invitees)
      .set({ attemptsUsed: 0 })
      .where(and(eq(invitees.id, inviteeId), eq(invitees.challengeId, challengeId)));

    await tx.insert(auditLogs).values({
      adminId: admin.id,
      challengeId,
      action: "reset_attempts",
      metadata: {
        inviteeId,
        displayName: existing.displayName,
        previousAttemptsUsed: existing.attemptsUsed,
      },
    });
  });

  revalidatePath(`/admin/challenges/${challengeId}`);
}

export async function reviewAttemptAction(
  challengeId: string,
  attemptId: string,
  approve: boolean
): Promise<void> {
  const admin = await requireAdmin();
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx
      .update(attempts)
      .set({
        flagged: !approve,
        reviewedByAdmin: true,
      })
      .where(and(eq(attempts.id, attemptId), eq(attempts.challengeId, challengeId)));

    await tx.insert(auditLogs).values({
      adminId: admin.id,
      challengeId,
      action: approve ? "approve_attempt" : "disqualify_attempt",
      metadata: { attemptId },
    });
  });

  revalidatePath(`/admin/challenges/${challengeId}`);
}
