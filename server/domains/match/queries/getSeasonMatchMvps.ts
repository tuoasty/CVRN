import {Err, Result} from "@/shared/types/result";
import {DBClient} from "@/shared/types/db";
import {serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findMatchMvpsBySeasonId} from "@/server/db/matchMvps.repo";
import type {MatchMvp} from "../types";

export async function getSeasonMatchMvps(supabase: DBClient, seasonId: string): Promise<Result<MatchMvp[]>> {
    try {
        const result = await findMatchMvpsBySeasonId(supabase, seasonId);
        if (!result.ok) logger.error({seasonId, error: result.error}, "Failed to load season match MVPs");
        return result;
    } catch (error) {
        return Err(serializeError(error));
    }
}
