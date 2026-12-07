import {DBClient} from "@/shared/types/db";
import {Result} from "@/shared/types/result";
import {rpcBracketContestStatus} from "@/server/db/bracketContests.repo";

export async function getBracketContestWindow(supabase: DBClient, seasonId: string): Promise<Result<string | null>> {
    return rpcBracketContestStatus(supabase, seasonId);
}
