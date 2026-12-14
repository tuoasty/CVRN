import {Err, Ok, Result} from "@/shared/types/result";
import {DBClient} from "@/shared/types/db";
import {serializeError} from "@/server/utils/serializeableError";
import {logger} from "@/server/utils/logger";
import {findMatchById} from "@/server/db/matches.repo";
import {findMatchMvp, upsertMatchMvp} from "@/server/db/matchMvps.repo";
import {findMediaPostById} from "@/server/db/mediaPost.repo";
import {assertMatchSlotFree, assignMediaToMatch, createMediaPost} from "@/server/domains/media";
import type {MediaPost} from "@/server/domains/media";
import {isMvpVisible, isResultOpen} from "@/shared/volleyball/matchResult";
import {candidatesForMatch} from "../queries/getMatchResultCandidates";
import type {MatchMvp} from "../types";

export type SaveMatchResultCommand = {
    matchId: string;
    playerId: string;
    title: string | null;
    authorId: string | null;
    imageFile: File | null;
    postId: string | null;
    userId: string;
};

export type SaveMatchResultOutput = {
    mvp: MatchMvp;
    post: MediaPost | null;
    graphicError: string | null;
};

const invalid = (message: string) => Err({message, code: "VALIDATION_ERROR" as const});

export async function saveMatchResult(supabase: DBClient, p: SaveMatchResultCommand): Promise<Result<SaveMatchResultOutput>> {
    try {
        const matchRes = await findMatchById(supabase, p.matchId);
        if (!matchRes.ok) return matchRes;
        const match = matchRes.value;
        if (!match) return Err({message: "Match not found", code: "NOT_FOUND"});
        if (match.is_forfeit === true) return invalid("A forfeited match has no results.");
        if (!isResultOpen(match)) return invalid("Results can be added once the match is completed.");

        const imageFile = p.imageFile && p.imageFile.size > 0 ? p.imageFile : null;
        if (imageFile && p.postId) return invalid("Upload a new graphic or pick an existing one, not both.");
        if (imageFile && !p.title?.trim()) return invalid("Title is required");
        if (p.postId) {
            const postRes = await findMediaPostById(supabase, p.postId);
            if (!postRes.ok) return postRes;
            if (!postRes.value) return Err({message: "Media post not found", code: "NOT_FOUND"});
            if (postRes.value.type !== "results") return invalid("That post is not a Results graphic.");
        }
        if (imageFile || p.postId) {
            const free = await assertMatchSlotFree(supabase, p.matchId, "results", p.postId ?? undefined);
            if (!free.ok) return free;
        }

        const [candidatesRes, savedRes] = await Promise.all([
            candidatesForMatch(supabase, match),
            findMatchMvp(supabase, p.matchId),
        ]);
        if (!candidatesRes.ok) return candidatesRes;
        if (!savedRes.ok) return savedRes;

        let teamId = candidatesRes.value.find(t => t.players.some(pl => pl.player_id === p.playerId))?.teamId ?? null;
        const saved = savedRes.value;
        if (!teamId && saved && saved.playerId === p.playerId && isMvpVisible(match, saved)) teamId = saved.teamId;
        if (!teamId) return invalid("That player was not on either roster for this match.");

        const upserted = await upsertMatchMvp(supabase, {matchId: p.matchId, playerId: p.playerId, teamId});
        if (!upserted.ok) {
            logger.error({matchId: p.matchId, error: upserted.error}, "Failed to save match MVP");
            return upserted;
        }

        let post: MediaPost | null = null;
        let graphicError: string | null = null;
        if (imageFile) {
            const created = await createMediaPost(supabase, {
                type: "results",
                title: p.title!.trim(),
                imageFile,
                authorId: p.authorId,
                matchId: p.matchId,
                userId: p.userId,
            });
            if (created.ok) post = created.value;
            else graphicError = created.error.message;
        } else if (p.postId) {
            const assigned = await assignMediaToMatch(supabase, {postId: p.postId, matchId: p.matchId});
            if (assigned.ok) post = assigned.value;
            else graphicError = assigned.error.message;
        }
        if (graphicError) logger.warn({matchId: p.matchId, graphicError}, "Match MVP saved but the Results graphic failed");

        return Ok({mvp: upserted.value, post, graphicError});
    } catch (error) {
        return Err(serializeError(error));
    }
}
