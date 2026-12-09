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
    bracket_contest_not_closed: {message: "The bracket contest has not closed.", code: "VALIDATION_ERROR"},
    bracket_contest_no_draft: {message: "There is no draft to publish.", code: "VALIDATION_ERROR"},
};

export async function rpcPublishBracketContest(admin: DBClient, userId: string, seasonId: string): Promise<Result<BracketContest>> {
    const {data, error} = await admin.rpc("publish_bracket_contest", {p_user_id: userId, p_season_id: seasonId});
    if (error) {
        const known = RAISED[error.message];
        if (known) return Err(createError(known.message, known.code, 400));
        return Err(serializeError(error, "DB_ERROR"));
    }
    return Ok(data);
}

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

const PAGE_SIZE = 1000;
const ID_CHUNK = 200;

export type PublishedBracketContest = {id: string; picks: Record<string, string>};

export type BracketContestEntrant = {
    entryId: string;
    displayName: string;
    username: string | null;
    avatarUrl: string | null;
    defaultAvatarIndex: number;
};

function toPublished(row: {id: string; bracket_contest_picks: {playoff_bracket_id: string; team_id: string}[]}): PublishedBracketContest {
    return {
        id: row.id,
        picks: Object.fromEntries(row.bracket_contest_picks.map((p) => [p.playoff_bracket_id, p.team_id])),
    };
}

export async function rpcBracketContestStatus(supabase: DBClient, seasonId: string): Promise<Result<string | null>> {
    const {data, error} = await supabase.rpc("bracket_contest_status", {p_season_id: seasonId});
    if (error) return Err(serializeError(error, "DB_ERROR"));
    return Ok(data ?? null);
}

export async function findPublishedBracketContests(
    supabase: DBClient,
    seasonId: string,
): Promise<Result<PublishedBracketContest[]>> {
    const entries: PublishedBracketContest[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
        const {data, error} = await supabase
            .from("bracket_contests")
            .select("id, bracket_contest_picks(playoff_bracket_id, team_id)")
            .eq("season_id", seasonId)
            .eq("status", "published")
            .order("id")
            .range(from, from + PAGE_SIZE - 1);
        if (error) return Err(serializeError(error, "DB_ERROR"));
        const page = data ?? [];
        entries.push(...page.map(toPublished));
        if (page.length < PAGE_SIZE) return Ok(entries);
    }
}

export async function findPublishedBracketContest(
    supabase: DBClient,
    seasonId: string,
    entryId: string,
): Promise<Result<PublishedBracketContest | null>> {
    const {data, error} = await supabase
        .from("bracket_contests")
        .select("id, bracket_contest_picks(playoff_bracket_id, team_id)")
        .eq("season_id", seasonId)
        .eq("status", "published")
        .eq("id", entryId)
        .maybeSingle();
    if (error) return Err(serializeError(error, "DB_ERROR"));
    return Ok(data ? toPublished(data) : null);
}

export async function rpcBracketContestEntrants(
    supabase: DBClient,
    seasonId: string,
): Promise<Result<BracketContestEntrant[]>> {
    const entrants: BracketContestEntrant[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
        const {data, error} = await supabase
            .rpc("bracket_contest_entrants", {p_season_id: seasonId})
            .order("entry_id")
            .range(from, from + PAGE_SIZE - 1);
        if (error) return Err(serializeError(error, "DB_ERROR"));
        const page = data ?? [];
        entrants.push(...page.map((row) => ({
            entryId: row.entry_id,
            displayName: row.display_name ?? "Discord user",
            username: row.username ?? null,
            avatarUrl: row.avatar_url ?? null,
            defaultAvatarIndex: row.default_avatar_index ?? 0,
        })));
        if (page.length < PAGE_SIZE) return Ok(entrants);
    }
}

export async function findBracketContestEntrantsAsAdmin(
    admin: DBClient,
    seasonId: string,
): Promise<Result<BracketContestEntrant[]>> {
    const contests: {id: string; user_id: string}[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
        const {data, error} = await admin
            .from("bracket_contests")
            .select("id, user_id")
            .eq("season_id", seasonId)
            .eq("status", "published")
            .order("id")
            .range(from, from + PAGE_SIZE - 1);
        if (error) return Err(serializeError(error, "DB_ERROR"));
        contests.push(...(data ?? []));
        if ((data ?? []).length < PAGE_SIZE) break;
    }

    const entrants: BracketContestEntrant[] = [];
    for (let from = 0; from < contests.length; from += ID_CHUNK) {
        const chunk = contests.slice(from, from + ID_CHUNK);
        const {data, error} = await admin
            .from("user_accounts")
            .select("user_id, discord_user_id, discord_display_name, discord_username, discord_avatar_url")
            .in("user_id", chunk.map((c) => c.user_id));
        if (error) return Err(serializeError(error, "DB_ERROR"));
        const accounts = new Map((data ?? []).map((a) => [a.user_id, a]));
        entrants.push(...chunk.flatMap((contest) => {
            const account = accounts.get(contest.user_id);
            if (!account) return [];
            return [{
                entryId: contest.id,
                displayName: account.discord_display_name ?? account.discord_username ?? "Discord user",
                username: account.discord_username,
                avatarUrl: account.discord_avatar_url,
                defaultAvatarIndex: Number((BigInt(account.discord_user_id) >> BigInt(22)) % BigInt(6)),
            }];
        }));
    }
    return Ok(entrants);
}
