import {DBClient} from "@/shared/types/db";
import {Err, Ok, Result} from "@/shared/types/result";
import {createError, serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {
    findPublishedBracketContest,
    type PublishedBracketContest,
    rpcBracketContestStatus,
} from "@/server/db/bracketContests.repo";
import {BRACKET_CONTEST_NOT_CLOSED} from "./getBracketContestBoard";

export const BRACKET_NOT_PUBLIC = "This bracket is not public.";

export async function getBracketContestEntry(
    supabase: DBClient,
    seasonId: string,
    entryId: string,
    {beforeClose = false}: {beforeClose?: boolean} = {},
): Promise<Result<PublishedBracketContest | null>> {
    try {
        if (!beforeClose) {
            const status = await rpcBracketContestStatus(supabase, seasonId);
            if (!status.ok) return status;
            if (status.value !== "closed") return Err(createError(BRACKET_CONTEST_NOT_CLOSED, "CONFLICT", 409));
        }
        const entry = await findPublishedBracketContest(supabase, seasonId, entryId);
        if (!entry.ok) return entry;
        return Ok(entry.value);
    } catch (error) {
        logger.error({error, seasonId, entryId}, "Unexpected error reading bracket contest entry");
        return Err(serializeError(error));
    }
}
