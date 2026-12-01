"use server"

import {Err, Result} from "@/shared/types/result";
import type {DBClient, Season} from "@/shared/types/db";
import {createServerSupabase} from "@/server/supabase/server";
import {getSupabaseAdmin} from "@/server/supabase/admin";
import {requireGroups, requireUser} from "@/server/domains/auth";
import {
    type BracketContestCounts,
    getBracketContestCounts,
    GetBracketContestCountsSchema,
    getMyBracketContest,
    GetMyBracketContestSchema,
    type MyBracketContest,
    saveBracketContest,
    SaveBracketContestSchema,
    setBracketContestClose,
    SetBracketContestCloseSchema,
} from "@/server/domains/bracketContest";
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

export async function getBracketContestCountsAction(input: unknown): Promise<Result<BracketContestCounts>> {
    const parsed = GetBracketContestCountsSchema.safeParse(input);
    if (!parsed.success) return Err({message: parsed.error.issues.map(i => i.message).join(", "), code: "VALIDATION_ERROR"});

    const supabase = await createServerSupabase();
    const guard = await requireGroups(supabase, ["super_admin"]);
    if (!guard.ok) return guard;

    return getBracketContestCounts(supabase, parsed.data);
}
