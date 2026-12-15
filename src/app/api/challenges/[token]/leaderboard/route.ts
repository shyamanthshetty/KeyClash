import { NextResponse } from "next/server";
import { getInviteeByToken } from "@/lib/db/queries/invitee";
import { getChallengeLeaderboard } from "@/lib/db/queries/leaderboard";

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { token } = await params;
  const invitee = await getInviteeByToken(token);

  if (!invitee) {
    return NextResponse.json({ error: "Invalid invite link" }, { status: 404 });
  }

  const rows = await getChallengeLeaderboard(invitee.challengeId);

  return NextResponse.json({
    entries: rows.map((row) => ({
      rank: row.rank,
      displayName: row.displayName,
      wpm: row.wpm,
      accuracy: row.accuracy,
      isCurrentInvitee: row.inviteeId === invitee.inviteeId,
    })),
    updatedAt: new Date().toISOString(),
  });
}
