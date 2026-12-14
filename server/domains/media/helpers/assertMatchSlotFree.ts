import { Err, Ok, Result } from '@/shared/types/result'
import { DBClient } from '@/shared/types/db'
import { findAllMediaPosts } from '@/server/db/mediaPost.repo'
import { SerializableError } from '@/server/utils/serializeableError'
import { MatchMediaSlot } from '../types'

const SLOT_LABELS: Record<MatchMediaSlot, string> = {
    gfx:     "Pick'ems graphic",
    video:   'VOD',
    results: 'Results graphic',
}

const RESULTS_SLOT_INDEX = 'media_posts_one_match_results'

export function isResultsSlotViolation(error: SerializableError): boolean {
    return error.message.includes(RESULTS_SLOT_INDEX)
}

export function matchSlotTakenError(slot: MatchMediaSlot): SerializableError {
    return {
        message: `This match already has a ${SLOT_LABELS[slot]} attached. Remove it first.`,
        code: 'MEDIA_MATCH_SLOT_TAKEN',
    }
}

export async function assertMatchSlotFree(
    supabase: DBClient,
    matchId: string,
    slot: MatchMediaSlot,
    excludePostId?: string,
): Promise<Result<void>> {
    const existing = await findAllMediaPosts(supabase, { matchId, type: slot })
    if (!existing.ok) return existing

    const taken = existing.value.some(p => p.id !== excludePostId)
    if (taken) return Err(matchSlotTakenError(slot))

    return Ok(undefined)
}
