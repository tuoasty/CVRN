"use server"

import {Err, Ok, Result} from "@/shared/types/result";
import type {DBClient, Season} from "@/shared/types/db";
import {createServerSupabase} from "@/server/supabase/server";
import {getSupabaseAdmin} from "@/server/supabase/admin";
import {requireGroups, requireUser} from "@/server/domains/auth";
import {
    BRACKET_CONTEST_NOT_CLOSED,
    type BracketContestBoard,
    getBracketContestWindow,
    BRACKET_NOT_PUBLIC,
    type BracketContestCounts,
    type BracketContestEntry,
    GetBracketContestEntrySchema,
    GetBracketContestBoardSchema,
    getBracketContestBoard,
    getBracketContestCounts,
    getBracketContestEntry,
    GetBracketContestCountsSchema,
    getMyBracketContest,
    GetMyBracketContestSchema,
    type MyBracketContest,
    publishBracketContest,
    PublishBracketContestSchema,
    saveBracketContest,
    SaveBracketContestSchema,
    setBracketContestClose,
    SetBracketContestCloseSchema,
} from "@/server/domains/bracketContest";
import {createPublicClient} from "@/server/supabase/server-public";
import {getCachedBracketContestBoard, getCachedBracketContestEntry, getCachedOpenBracketContestBoard} from "@/server/cache/publicReads";
import {createError, serializeError} from "@/server/utils/serializeableError";
import {revalidatePublicData} from "@/server/cache/revalidate";
import {CACHE_TAGS} from "@/server/cache/tags";

export async function setBracketContestCloseAction(input: unknown): Promise<Result<Season>> {
    const parsed = SetBracketContestCloseSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireGroups(supabase, ["admin"], {action: "setBracketContestClose", target: parsed.data});
    if (!guard.ok) return guard;

    const result = await setBracketContestClose(supabase, parsed.data);
    if (result.ok) revalidatePublicData([CACHE_TAGS.seasons]);
    return result;
}

export async function getMyBracketContestAction(input: unknown): Promise<Result<MyBracketContest | null>> {
    const parsed = GetMyBracketContestSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireUser(supabase);
    if (!guard.ok) return guard;

    return getMyBracketContest(supabase, guard.value.userId, parsed.data);
}

export async function saveBracketContestAction(input: unknown): Promise<Result<MyBracketContest>> {
    const parsed = SaveBracketContestSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireUser(supabase);
    if (!guard.ok) return guard;

    return saveBracketContest(supabase, getSupabaseAdmin() as unknown as DBClient, guard.value.userId, parsed.data);
}

export async function publishBracketContestAction(input: unknown): Promise<Result<MyBracketContest>> {
    const parsed = PublishBracketContestSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireUser(supabase);
    if (!guard.ok) return guard;

    const result = await publishBracketContest(supabase, getSupabaseAdmin() as unknown as DBClient, guard.value.userId, parsed.data);
    if (result.ok) revalidatePublicData([CACHE_TAGS.playoffs]);
    return result;
}

export async function getBracketContestCountsAction(input: unknown): Promise<Result<BracketContestCounts>> {
    const parsed = GetBracketContestCountsSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireGroups(supabase, ["super_admin"]);
    if (!guard.ok) return guard;

    return getBracketContestCounts(supabase, parsed.data);
}

export async function getBracketContestBoardAction(input: unknown): Promise<Result<BracketContestBoard>> {
    const parsed = GetBracketContestBoardSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    try {
        const status = await getBracketContestWindow(createPublicClient(), parsed.data.seasonId);
        if (!status.ok) return status;
        if (status.value === "open") return Ok(await getCachedOpenBracketContestBoard(parsed.data.seasonId));
        if (status.value !== "closed") return Err(createError(BRACKET_CONTEST_NOT_CLOSED, "CONFLICT", 409));
        return Ok(await getCachedBracketContestBoard(parsed.data.seasonId));
    } catch (error) {
        return Err(serializeError(error));
    }
}

export async function getBracketContestEntryAction(input: unknown): Promise<Result<BracketContestEntry>> {
    const parsed = GetBracketContestEntrySchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});
    const {seasonId, entryId} = parsed.data;

    try {
        const status = await getBracketContestWindow(createPublicClient(), seasonId);
        if (!status.ok) return status;
        const open = status.value === "open";
        if (!open && status.value !== "closed") return Err(createError(BRACKET_CONTEST_NOT_CLOSED, "CONFLICT", 409));
        const board = open ? await getCachedOpenBracketContestBoard(seasonId) : await getCachedBracketContestBoard(seasonId);
        const row = board.rows.find((r) => r.entryId === entryId);
        let entry = null;
        if (row && open) {
            const live = await getBracketContestEntry(getSupabaseAdmin() as unknown as DBClient, seasonId, entryId, {beforeClose: true});
            if (!live.ok) return live;
            entry = live.value;
        } else if (row) {
            entry = await getCachedBracketContestEntry(seasonId, entryId);
        }
        if (!row || !entry) return Err(createError(BRACKET_NOT_PUBLIC, "NOT_FOUND", 404));
        return Ok({row, entries: board.rows.length, picks: entry.picks});
    } catch (error) {
        return Err(serializeError(error));
    }
}

export async function getAdminBracketContestBoardAction(input: unknown): Promise<Result<BracketContestBoard>> {
    const parsed = GetBracketContestBoardSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireGroups(supabase, ["admin"]);
    if (!guard.ok) return guard;

    return getBracketContestBoard(getSupabaseAdmin() as unknown as DBClient, parsed.data.seasonId, {beforeClose: true});
}

export async function getAdminBracketContestEntryAction(input: unknown): Promise<Result<BracketContestEntry>> {
    const parsed = GetBracketContestEntrySchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});
    const {seasonId, entryId} = parsed.data;

    const supabase = await createServerSupabase();
    const guard = await requireGroups(supabase, ["admin"]);
    if (!guard.ok) return guard;

    const admin = getSupabaseAdmin() as unknown as DBClient;
    const board = await getBracketContestBoard(admin, seasonId, {beforeClose: true});
    if (!board.ok) return board;
    const entry = await getBracketContestEntry(admin, seasonId, entryId, {beforeClose: true});
    if (!entry.ok) return entry;
    const row = board.value.rows.find((r) => r.entryId === entryId);
    if (!row || !entry.value) return Err(createError(BRACKET_NOT_PUBLIC, "NOT_FOUND", 404));
    return Ok({row, entries: board.value.rows.length, picks: entry.value.picks});
}
