import {DBClient, Season} from "@/shared/types/db";
import {Err, Result} from "@/shared/types/result";
import {serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findSeasonById, updateBracketContestClose} from "@/server/db/seasons.repo";
import {getBracketContestStatus} from "@/shared/bracketContest/status";
import type {SetBracketContestCloseInput} from "../types";

export async function setBracketContestClose(
    supabase: DBClient,
    input: SetBracketContestCloseInput,
    now: number = Date.now(),
): Promise<Result<Season>> {
    try {
        const found = await findSeasonById(supabase, input.seasonId);
        if (!found.ok) return found;
        const season = found.value;
        if (!season) return Err({message: "Season not found", code: "NOT_FOUND"});

        if (!season.playoff_started) {
            return Err({message: "Generate the playoff bracket before setting a contest close time.", code: "VALIDATION_ERROR"});
        }
        if (getBracketContestStatus(season, now) === "closed") {
            return Err({message: "The bracket contest has closed. Reset the playoff bracket to reopen it.", code: "VALIDATION_ERROR"});
        }

        const closesAt = input.closesAt === null ? null : new Date(input.closesAt).toISOString();
        const updated = await updateBracketContestClose(supabase, input.seasonId, closesAt);
        if (updated.ok) logger.info({seasonId: input.seasonId, closesAt}, "Bracket contest close time set");
        return updated;
    } catch (error) {
        logger.error({error}, "Unexpected error setting bracket contest close time");
        return Err(serializeError(error));
    }
}
