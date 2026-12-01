import {DBClient} from "@/shared/types/db";
import {Err, Result} from "@/shared/types/result";
import {serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {countBracketContestsBySeasonId} from "@/server/db/bracketContests.repo";
import type {BracketContestCounts, GetBracketContestCountsInput} from "../types";

export async function getBracketContestCounts(
    supabase: DBClient,
    input: GetBracketContestCountsInput,
): Promise<Result<BracketContestCounts>> {
    try {
        return await countBracketContestsBySeasonId(supabase, input.seasonId);
    } catch (error) {
        logger.error({error}, "Unexpected error counting bracket contests");
        return Err(serializeError(error));
    }
}
