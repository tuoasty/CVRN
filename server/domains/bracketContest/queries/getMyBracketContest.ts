import {DBClient} from "@/shared/types/db";
import {Err, Ok, Result} from "@/shared/types/result";
import {serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findOwnBracketContest} from "@/server/db/bracketContests.repo";
import {toMyBracketContest} from "../helpers/toMyBracketContest";
import type {GetMyBracketContestInput, MyBracketContest} from "../types";

export async function getMyBracketContest(
    supabase: DBClient,
    userId: string,
    input: GetMyBracketContestInput,
): Promise<Result<MyBracketContest | null>> {
    try {
        const found = await findOwnBracketContest(supabase, userId, input.seasonId);
        if (!found.ok) return found;
        return Ok(found.value ? toMyBracketContest(found.value) : null);
    } catch (error) {
        logger.error({error}, "Unexpected error loading own bracket contest");
        return Err(serializeError(error));
    }
}
