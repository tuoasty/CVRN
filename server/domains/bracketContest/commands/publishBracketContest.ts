import {DBClient} from "@/shared/types/db";
import {Err, Ok, Result} from "@/shared/types/result";
import {createError, serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findPlayoffBracketsBySeasonId} from "@/server/db/playoff.repo";
import {findPlayoffMatchesFullBySeason} from "@/server/db/matches.repo";
import {findOwnBracketContest, rpcPublishBracketContest} from "@/server/db/bracketContests.repo";
import {buildPickGraph, validatePicks} from "@/shared/bracketContest/pickGraph";
import {toMyBracketContest} from "../helpers/toMyBracketContest";
import type {MyBracketContest, PublishBracketContestInput} from "../types";

export async function publishBracketContest(
    supabase: DBClient,
    admin: DBClient,
    userId: string,
    input: PublishBracketContestInput,
): Promise<Result<MyBracketContest>> {
    try {
        const [own, brackets, matches] = await Promise.all([
            findOwnBracketContest(supabase, userId, input.seasonId),
            findPlayoffBracketsBySeasonId(supabase, input.seasonId),
            findPlayoffMatchesFullBySeason(supabase, input.seasonId),
        ]);
        if (!own.ok) return own;
        if (!brackets.ok) return brackets;
        if (!matches.ok) return matches;
        if (!own.value) return Err(createError("There is no draft to publish.", "VALIDATION_ERROR", 400));

        const entry = toMyBracketContest(own.value);
        const graph = buildPickGraph(brackets.value, matches.value);
        if (validatePicks(graph, entry.picks, {complete: true}).length > 0) {
            return Err(createError("This draft is not a complete bracket.", "VALIDATION_ERROR", 400));
        }

        const published = await rpcPublishBracketContest(admin, userId, input.seasonId);
        if (!published.ok) return published;

        logger.info({userId, seasonId: input.seasonId}, "Bracket contest draft published after close");
        return Ok({...entry, status: published.value.status, updatedAt: published.value.updated_at});
    } catch (error) {
        logger.error({error}, "Unexpected error publishing bracket contest draft");
        return Err(serializeError(error));
    }
}
