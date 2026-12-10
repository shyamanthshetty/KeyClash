import { z } from "zod";

export const createChallengeSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters")
      .max(120, "Title must be 120 characters or fewer"),
    mode: z.enum(["time", "words"]),
    amount: z.coerce
      .number()
      .int("Amount must be a whole number"),
    deadline: z
      .string()
      .min(1, "Deadline is required")
      .transform((val) => new Date(val))
      .refine((date) => !Number.isNaN(date.getTime()), "Invalid deadline date")
      .refine((date) => date.getTime() > Date.now(), "Deadline must be in the future"),
    maxAttempts: z.coerce
      .number()
      .int("Max attempts must be a whole number")
      .min(1, "Must allow at least 1 attempt")
      .max(10, "Maximum 10 attempts allowed")
      .default(3),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "time" && (data.amount < 15 || data.amount > 300)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: "Time mode must be between 15 and 300 seconds",
      });
    }
    if (data.mode === "words" && (data.amount < 10 || data.amount > 200)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: "Words mode must be between 10 and 200 words",
      });
    }
  });

export type CreateChallengeInput = z.infer<typeof createChallengeSchema>;
