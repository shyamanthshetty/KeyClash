import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "superadmin",
  "admin",
  "contestant",
]);
export const challengeModeEnum = pgEnum("challenge_mode", ["time", "words"]);
export const challengeStatusEnum = pgEnum("challenge_status", ["active", "closed"]);
export const attemptStatusEnum = pgEnum("attempt_status", [
  "started",
  "completed",
  "abandoned",
]);

export interface KeystrokeEvent {
  k: string;
  t: number;
}

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  username: text("username").unique(),
  passwordHash: text("password_hash"),
  role: userRoleEnum("role").notNull().default("contestant"),
  image: text("image"),
  emailVerified: timestamp("email_verified", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const oauthAccounts = pgTable(
  "oauth_accounts",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    type: text("type").notNull().default("oauth"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.provider, table.providerAccountId] }),
    index("oauth_accounts_user_id_idx").on(table.userId),
  ]
);

export const challenges = pgTable(
  "challenges",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    mode: challengeModeEnum("mode").notNull(),
    amount: integer("amount").notNull(),
    seed: text("seed").notNull(),
    deadline: timestamp("deadline", { withTimezone: true }).notNull(),
    maxAttempts: integer("max_attempts").notNull().default(3),
    status: challengeStatusEnum("status").notNull().default("active"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("challenges_created_by_idx").on(table.createdBy),
    index("challenges_status_deadline_idx").on(table.status, table.deadline),
  ]
);

export const invitees = pgTable(
  "invitees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    token: text("token").notNull(),
    displayName: text("display_name").notNull(),
    nameLocked: boolean("name_locked").notNull().default(false),
    attemptsUsed: integer("attempts_used").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("invitees_token_uidx").on(table.token),
    index("invitees_challenge_id_idx").on(table.challengeId),
    index("invitees_user_id_idx").on(table.userId),
  ]
);

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inviteeId: uuid("invitee_id")
      .notNull()
      .references(() => invitees.id, { onDelete: "cascade" }),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    status: attemptStatusEnum("status").notNull().default("started"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    wpm: integer("wpm"),
    rawWpm: integer("raw_wpm"),
    accuracy: real("accuracy"),
    flagged: boolean("flagged").notNull().default(false),
    flagReasons: jsonb("flag_reasons").$type<string[]>().default([]).notNull(),
    reviewedByAdmin: boolean("reviewed_by_admin").notNull().default(false),
    keystrokes: jsonb("keystrokes").$type<KeystrokeEvent[]>(),
    missedLetters: jsonb("missed_letters")
      .$type<Record<string, number>>()
      .default({})
      .notNull(),
  },
  (table) => [
    index("attempts_invitee_id_idx").on(table.inviteeId),
    index("attempts_user_id_idx").on(table.userId),
    index("attempts_challenge_status_flagged_idx").on(
      table.challengeId,
      table.status,
      table.flagged
    ),
  ]
);

export const practiceRuns = pgTable(
  "practice_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: challengeModeEnum("mode").notNull(),
    amount: integer("amount").notNull(),
    seed: text("seed").notNull(),
    wpm: integer("wpm").notNull(),
    rawWpm: integer("raw_wpm").notNull(),
    accuracy: real("accuracy").notNull(),
    missedLetters: jsonb("missed_letters")
      .$type<Record<string, number>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("practice_runs_user_id_idx").on(table.userId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("audit_logs_challenge_id_idx").on(table.challengeId)]
);
