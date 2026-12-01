import {BracketContest, DBClient} from "@/shared/types/db";
import type {ErrorCode} from "@/shared/types/errorCode";
import {Err, Ok, Result} from "@/shared/types/result";
import {createError, serializeError} from "@/server/utils/serializeableError";

export type BracketContestWithPicks = BracketContest & {
    bracket_contest_picks: {playoff_bracket_id: string; team_id: string}[];
};

export type SaveBracketContestRow = {
    userId: string;
    seasonId: string;
    status: BracketContest["status"];
    picks: {bracket_id: string; team_id: string}[];
};

const RAISED: Record<string, {message: string; code: ErrorCode}> = {
    bracket_contest_closed: {message: "The bracket contest is closed.", code: "BRACKET_CONTEST_CLOSED"},
    bracket_contest_published: {message: "A published bracket can only be republished complete.", code: "VALIDATION_ERROR"},
    bracket_contest_foreign_bracket: {message: "A pick belongs to another season's bracket.", code: "VALIDATION_ERROR"},
};

export async function findOwnBracketContest(
    supabase: DBClient,
    userId: string,
    seasonId: string,
): Promise<Result<BracketContestWithPicks | null>> {
    const {data, error} = await supabase
        .from("bracket_contests")
        .select("*, bracket_contest_picks(playoff_bracket_id, team_id)")
        .eq("user_id", userId)
        .eq("season_id", seasonId)
        .maybeSingle();
    if (error) return Err(serializeError(error, "DB_ERROR"));
    return Ok(data);
}

export async function rpcSaveBracketContest(admin: DBClient, row: SaveBracketContestRow): Promise<Result<BracketContest>> {
    const {data, error} = await admin.rpc("save_bracket_contest", {
        p_user_id: row.userId,
        p_season_id: row.seasonId,
        p_status: row.status,
        p_picks: row.picks,
    });
    if (error) {
        const known = RAISED[error.message];
        if (known) return Err(createError(known.message, known.code, known.code === "BRACKET_CONTEST_CLOSED" ? 409 : 400));
        return Err(serializeError(error, "DB_ERROR"));
    }
    return Ok(data);
}

export async function countBracketContestsBySeasonId(
    supabase: DBClient,
    seasonId: string,
): Promise<Result<{published: number; drafts: number}>> {
    const {data, error} = await supabase
        .from("bracket_contests")
        .select("status")
        .eq("season_id", seasonId);
    if (error) return Err(serializeError(error, "DB_ERROR"));
    const published = (data ?? []).filter((row) => row.status === "published").length;
    return Ok({published, drafts: (data ?? []).length - published});
}
