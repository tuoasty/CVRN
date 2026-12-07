import {DBClient} from "@/shared/types/db";
import {Err, Ok, Result} from "@/shared/types/result";
import {createError} from "@/server/utils/serializeableError";

export async function requireUser(supabase: DBClient): Promise<Result<{userId: string}>> {
    const {data: {user}} = await supabase.auth.getUser();
    if (!user) return Err(createError("Sign in to continue.", "UNAUTHORIZED", 401));
    return Ok({userId: user.id});
}
