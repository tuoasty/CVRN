import { Err, Ok, Result } from '@/shared/types/result'
import { DBClient } from '@/shared/types/db'
import { serializeError } from '@/server/utils/serializeableError'
import { logger } from '@/server/utils/logger'
import { findMediaPostById, updateMediaPostMatch } from '@/server/db/mediaPost.repo'
import { findMatchById } from '@/server/db/matches.repo'
import { findMatchMvp } from '@/server/db/matchMvps.repo'
import { isMvpVisible, isResultOpen } from '@/shared/volleyball/matchResult'
import { assertMatchSlotFree, isResultsSlotViolation, matchSlotTakenError } from '../helpers/assertMatchSlotFree'
import { AssignMediaToMatchInput, MatchMediaSlot, MediaPost } from '../types'

function toSlot(postType: string): MatchMediaSlot | null {
    return postType === 'gfx' || postType === 'video' || postType === 'results' ? postType : null
}

async function assertResultsAttachable(supabase: DBClient, matchId: string): Promise<Result<void>> {
    const matchRes = await findMatchById(supabase, matchId)
    if (!matchRes.ok) return matchRes
    const match = matchRes.value
    if (!match) return Err({ message: 'Match not found', code: 'NOT_FOUND' })
    if (match.is_forfeit === true) {
        return Err({ message: 'A forfeited match has no results.', code: 'VALIDATION_ERROR' })
    }
    if (!isResultOpen(match)) {
        return Err({ message: 'Results can be added once the match is completed.', code: 'VALIDATION_ERROR' })
    }

    const mvpRes = await findMatchMvp(supabase, matchId)
    if (!mvpRes.ok) return mvpRes
    if (!isMvpVisible(match, mvpRes.value)) {
        return Err({ message: 'Pick the match MVP before attaching a Results graphic.', code: 'VALIDATION_ERROR' })
    }
    return Ok(undefined)
}

export async function assignMediaToMatch(
    supabase: DBClient,
    p: AssignMediaToMatchInput,
): Promise<Result<MediaPost>> {
    try {
        const lookup = await findMediaPostById(supabase, p.postId)
        if (!lookup.ok) return lookup

        const post = lookup.value
        if (!post) return Err({ message: 'Media post not found', code: 'NOT_FOUND' })

        if (p.matchId !== null) {
            const slot = toSlot(post.type)
            if (!slot) {
                return Err({ message: "Only Pick'ems, VOD and Results posts can be attached to a match", code: 'VALIDATION_ERROR' })
            }

            if (slot === 'results') {
                const attachable = await assertResultsAttachable(supabase, p.matchId)
                if (!attachable.ok) return attachable
            }

            const free = await assertMatchSlotFree(supabase, p.matchId, slot, post.id)
            if (!free.ok) return free
        }

        const updated = await updateMediaPostMatch(supabase, p.postId, p.matchId)
        if (!updated.ok) {
            logger.error({ postId: p.postId, matchId: p.matchId, error: updated.error }, 'Failed to assign media post to match')
            if (post.type === 'results' && isResultsSlotViolation(updated.error)) {
                return Err(matchSlotTakenError('results'))
            }
            return updated
        }

        return Ok(updated.value)
    } catch (error) {
        return Err(serializeError(error))
    }
}
