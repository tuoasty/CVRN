import {DBClient} from "@/shared/types/db";
import {Err, Ok, Result} from "@/shared/types/result";
import {createError, serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findPlayoffBracketsBySeasonId} from "@/server/db/playoff.repo";
import {findPlayoffMatchesFullBySeason} from "@/server/db/matches.repo";
import {
    findBracketContestEntrantsAsAdmin,
    findPublishedBracketContests,
    rpcBracketContestEntrants,
    rpcBracketContestStatus,
} from "@/server/db/bracketContests.repo";
import {buildPickGraph, type Picks, prunePicks} from "@/shared/bracketContest/pickGraph";
import {buildPredictionStats} from "@/shared/bracketContest/predictionStats";
import {buildActualState, buildScoringModel, rankEntries, scoreEntry} from "@/shared/bracketContest/scoring";
import type {BracketContestBoard} from "../types";

export const BRACKET_CONTEST_NOT_CLOSED = "The bracket contest has not closed.";

export async function getBracketContestBoard(
    supabase: DBClient,
    seasonId: string,
    {beforeClose = false}: {beforeClose?: boolean} = {},
): Promise<Result<BracketContestBoard>> {
    try {
        if (!beforeClose) {
            const status = await rpcBracketContestStatus(supabase, seasonId);
            if (!status.ok) return status;
            if (status.value !== "closed") return Err(createError(BRACKET_CONTEST_NOT_CLOSED, "CONFLICT", 409));
        }

        const [brackets, matches, entries, entrants] = await Promise.all([
            findPlayoffBracketsBySeasonId(supabase, seasonId),
            findPlayoffMatchesFullBySeason(supabase, seasonId),
            findPublishedBracketContests(supabase, seasonId),
            beforeClose
                ? findBracketContestEntrantsAsAdmin(supabase, seasonId)
                : rpcBracketContestEntrants(supabase, seasonId),
        ]);
        if (!brackets.ok) return brackets;
        if (!matches.ok) return matches;
        if (!entries.ok) return entries;
        if (!entrants.ok) return entrants;

        const graph = buildPickGraph(brackets.value, matches.value);
        const model = buildScoringModel(graph);
        const actual = buildActualState(model, graph, matches.value);
        const profiles = new Map(entrants.value.map((e) => [e.entryId, e]));

        const countedPicks: Picks[] = [];
        const scored = entries.value.flatMap((entry) => {
            const profile = profiles.get(entry.id);
            if (!profile) {
                logger.warn({seasonId, entryId: entry.id}, "Bracket contest entry has no entrant profile");
                return [];
            }
            const picks = prunePicks(graph, entry.picks).picks;
            countedPicks.push(picks);
            const score = scoreEntry(model, graph, actual, picks);
            return [{
                entryId: entry.id,
                displayName: profile.displayName,
                username: profile.username,
                avatarUrl: profile.avatarUrl,
                defaultAvatarIndex: profile.defaultAvatarIndex,
                points: score.points,
                correct: score.correct,
                decided: score.correct + score.incorrect,
            }];
        });

        return Ok({
            max: model.max,
            nodeCount: model.nodeCount,
            rows: rankEntries(scored, (row) => row.displayName),
            stats: buildPredictionStats(model, graph, countedPicks),
        });
    } catch (error) {
        logger.error({error, seasonId}, "Unexpected error building bracket contest board");
        return Err(serializeError(error));
    }
}
