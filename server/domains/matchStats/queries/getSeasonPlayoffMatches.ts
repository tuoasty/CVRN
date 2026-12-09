import {DBClient} from "@/shared/types/db";
import {Ok, Result} from "@/shared/types/result";
import {findPlayoffMatchesBySeason} from "@/server/db/matches.repo";
import {findMatchSheetConfigsByMatchIds} from "@/server/db/matchSheetConfig.repo";
import {findMatchPlayerCounts} from "@/server/db/playerMatchStats.repo";
import {PlayoffMatchStatRow} from "@/server/domains/matchStats/types";

export async function getSeasonPlayoffMatches(supabase: DBClient, seasonId: string): Promise<Result<PlayoffMatchStatRow[]>> {
    const matchesResult = await findPlayoffMatchesBySeason(supabase, seasonId);
    if (!matchesResult.ok) return matchesResult;

    const matchIds = matchesResult.value.map(m => m.id);

    const configsResult = await findMatchSheetConfigsByMatchIds(supabase, matchIds);
    if (!configsResult.ok) return configsResult;
    const configByMatch = new Map(configsResult.value.map(c => [c.match_id, c]));

    const countsResult = await findMatchPlayerCounts(supabase, [...configByMatch.keys()]);
    if (!countsResult.ok) return countsResult;
    const counts = countsResult.value;

    const rows: PlayoffMatchStatRow[] = matchesResult.value.map(m => {
        const cfg = configByMatch.get(m.id) ?? null;
        const bracket = m.playoff_brackets?.[0] ?? null;
        const count = cfg ? counts.get(m.id) : undefined;
        return {
            matchId: m.id,
            matchCode: m.match_code,
            round: bracket?.round ?? null,
            displayOrder: bracket?.display_order ?? null,
            status: m.status,
            homeTeamId: m.home_team_id,
            awayTeamId: m.away_team_id,
            homeSets: m.home_sets_won,
            awaySets: m.away_sets_won,
            isForfeit: m.is_forfeit ?? false,
            scheduledAt: m.scheduled_at,
            configId: cfg?.id ?? null,
            sheetId: cfg?.sheet_id ?? null,
            synced: (count?.rows ?? 0) > 0,
            playerCount: count?.played ?? 0,
        };
    });

    return Ok(rows);
}
