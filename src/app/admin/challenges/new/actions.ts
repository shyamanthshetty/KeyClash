"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getHttpDb } from "@/lib/db";
import { challenges } from "@/lib/db/schema";
import { createChallengeSchema } from "@/lib/validators/challenge";

export interface CreateChallengeState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

export async function createChallengeAction(
  _prevState: CreateChallengeState,
  formData: FormData
): Promise<CreateChallengeState> {
  const admin = await requireAdmin();

  const raw = {
    title: formData.get("title"),
    mode: formData.get("mode"),
    amount: formData.get("amount"),
    deadline: formData.get("deadline"),
    maxAttempts: formData.get("maxAttempts") || "3",
  };

  const parsed = createChallengeSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: "Please fix the validation errors below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const db = getHttpDb();
  const seed = crypto.randomUUID();

  const [created] = await db
    .insert(challenges)
    .values({
      title: parsed.data.title,
      mode: parsed.data.mode,
      amount: parsed.data.amount,
      seed,
      deadline: parsed.data.deadline,
      maxAttempts: parsed.data.maxAttempts,
      status: "active",
      createdBy: admin.id,
    })
    .returning({ id: challenges.id });

  redirect(`/admin/challenges/${created.id}`);
}
