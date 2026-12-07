import {DBClient} from "@/shared/types/db";
import {Err, Ok, Result} from "@/shared/types/result";
import {createError, serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findPlayoffBracketsBySeasonId} from "@/server/db/playoff.repo";
import {findPlayoffMatchesFullBySeason} from "@/server/db/matches.repo";
import {rpcSaveBracketContest} from "@/server/db/bracketContests.repo";
import {buildPickGraph, validatePicks} from "@/shared/bracketContest/pickGraph";
import type {MyBracketContest, SaveBracketContestInput} from "../types";

export async function saveBracketContest(
    supabase: DBClient,
    admin: DBClient,
    userId: string,
    input: SaveBracketContestInput,
): Promise<Result<MyBracketContest>> {
    try {
        const [brackets, matches] = await Promise.all([
            findPlayoffBracketsBySeasonId(supabase, input.seasonId),
            findPlayoffMatchesFullBySeason(supabase, input.seasonId),
        ]);
        if (!brackets.ok) return brackets;
        if (!matches.ok) return matches;
        if (brackets.value.length === 0) {
            return Err(createError("This season has no playoff bracket.", "VALIDATION_ERROR", 400));
        }

        const graph = buildPickGraph(brackets.value, matches.value);
        const picks = Object.fromEntries(input.picks.map((p) => [p.bracketId, p.teamId]));
        const issues = validatePicks(graph, picks, {complete: input.publish});
        if (issues.length > 0) {
            const message = input.publish && issues.every((i) => i.reason === "missing")
                ? "Pick every match before publishing."
                : "Some picks do not fit the bracket. Reload and try again.";
            return Err(createError(message, "VALIDATION_ERROR", 400));
        }

        const saved = await rpcSaveBracketContest(admin, {
            userId,
            seasonId: input.seasonId,
            status: input.publish ? "published" : "draft",
            picks: input.picks.map((p) => ({bracket_id: p.bracketId, team_id: p.teamId})),
        });
        if (!saved.ok) return saved;

        logger.info({userId, seasonId: input.seasonId, status: saved.value.status, picks: input.picks.length}, "Bracket contest saved");
        return Ok({id: saved.value.id, status: saved.value.status, updatedAt: saved.value.updated_at, picks});
    } catch (error) {
        logger.error({error}, "Unexpected error saving bracket contest");
        return Err(serializeError(error));
    }
}
