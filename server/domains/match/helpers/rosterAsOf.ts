import {DBClient, Match} from "@/shared/types/db";
import type {RosterAsOf} from "../queries/getTeamRosters";

export async function rosterAsOfFor(supabase: DBClient, match: Match): Promise<RosterAsOf | null> {
    if (!match.scheduled_at) return null;
    const seasonRes = await supabase
        .from("seasons")
        .select("season_number")
        .eq("id", match.season_id)
        .maybeSingle();
    const seasonNumber = seasonRes.data?.season_number ?? 1;
    return {at: match.scheduled_at, trustJoinedAt: seasonNumber >= 2};
}
