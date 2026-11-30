"use server"

import {Err, Result} from "@/shared/types/result";
import type {Season} from "@/shared/types/db";
import {createServerSupabase} from "@/server/supabase/server";
import {requireGroups} from "@/server/domains/auth";
import {setBracketContestClose, SetBracketContestCloseSchema} from "@/server/domains/bracketContest";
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
