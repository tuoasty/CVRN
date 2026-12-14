import {Err, Ok, Result} from "@/shared/types/result";
import {DBClient, Match} from "@/shared/types/db";
import {serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findMatchById} from "@/server/db/matches.repo";
import {findTeamsByIdsForMatch} from "@/server/db/teams.repo";
import {rosterAsOfFor} from "../helpers/rosterAsOf";
import {getTeamRosters} from "./getTeamRosters";
import type {MatchResultTeam} from "../types";

export async function candidatesForMatch(supabase: DBClient, match: Match): Promise<Result<MatchResultTeam[]>> {
    const homeId = match.home_team_id;
    const awayId = match.away_team_id;
    if (!homeId || !awayId) return Ok([]);

    const asOf = await rosterAsOfFor(supabase, match);
    const [teamsRes, rostersRes] = await Promise.all([
        findTeamsByIdsForMatch(supabase, [homeId, awayId]),
        getTeamRosters(supabase, homeId, awayId, asOf),
    ]);
    if (!teamsRes.ok) return teamsRes;
    if (!rostersRes.ok) return rostersRes;

    const nameById = new Map(teamsRes.value.map(t => [t.id, t.name]));
    const home: MatchResultTeam = {teamId: homeId, name: nameById.get(homeId) ?? "Home", players: rostersRes.value.home};
    const away: MatchResultTeam = {teamId: awayId, name: nameById.get(awayId) ?? "Away", players: rostersRes.value.away};
    const awayWon = (match.away_sets_won ?? 0) > (match.home_sets_won ?? 0);
    return Ok(awayWon ? [away, home] : [home, away]);
}

export async function getMatchResultCandidates(supabase: DBClient, matchId: string): Promise<Result<MatchResultTeam[]>> {
    try {
        const matchRes = await findMatchById(supabase, matchId);
        if (!matchRes.ok) return matchRes;
        if (!matchRes.value) return Err({message: "Match not found", code: "NOT_FOUND"});
        const result = await candidatesForMatch(supabase, matchRes.value);
        if (!result.ok) logger.error({matchId, error: result.error}, "Failed to load match result candidates");
        return result;
    } catch (error) {
        return Err(serializeError(error));
    }
}
