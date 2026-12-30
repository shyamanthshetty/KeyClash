import { sql } from "drizzle-orm";
import { getHttpDb } from "@/lib/db";

export interface LeaderboardEntry {
  rank: number;
  inviteeId: string;
  displayName: string;
  wpm: number;
  accuracy: number;
  finishedAt: Date;
}

/**
 * Returns the ranked leaderboard for a challenge using PostgreSQL DISTINCT ON
 * (best unflagged completed attempt per invitee) and RANK() with tie-breaking:
 * higher WPM -> higher accuracy -> earliest finish time.
 */
export async function getChallengeLeaderboard(
  challengeId: string
): Promise<LeaderboardEntry[]> {
  const db = getHttpDb();

  const result = await db.execute<{
    rank: number;
    inviteeId: string;
    displayName: string;
    wpm: number;
    accuracy: number;
    finishedAt: Date | string;
  }>(sql`
    WITH best_attempts AS (
      SELECT DISTINCT ON (a.invitee_id)
        a.invitee_id,
        i.display_name,
        a.wpm,
        a.accuracy,
        a.finished_at
      FROM attempts a
      INNER JOIN invitees i ON i.id = a.invitee_id
      WHERE a.challenge_id = ${challengeId}
        AND a.status = 'completed'
        AND a.flagged = false
        AND a.wpm IS NOT NULL
      ORDER BY a.invitee_id, a.wpm DESC, a.accuracy DESC, a.finished_at ASC
    )
    SELECT
      RANK() OVER (ORDER BY wpm DESC, accuracy DESC, finished_at ASC)::int AS rank,
      invitee_id AS "inviteeId",
      display_name AS "displayName",
      wpm::int AS wpm,
      accuracy::real AS accuracy,
      finished_at AS "finishedAt"
    FROM best_attempts
    ORDER BY rank ASC, finished_at ASC
  `);

  return result.rows.map((row) => ({
    rank: Number(row.rank),
    inviteeId: row.inviteeId,
    displayName: row.displayName,
    wpm: Number(row.wpm),
    accuracy: Number(row.accuracy),
    finishedAt:
      row.finishedAt instanceof Date
        ? row.finishedAt
        : new Date(row.finishedAt),
  }));
}
