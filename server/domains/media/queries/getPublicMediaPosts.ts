import { Err, Ok, Result } from '@/shared/types/result'
import { DBClient } from '@/shared/types/db'
import { serializeError } from '@/server/utils/serializeableError'
import { logger } from '@/server/utils/logger'
import { findAllMediaPosts, findHiddenResultsPostIds } from '@/server/db/mediaPost.repo'
import { MediaPost } from '../types'

export async function getPublicMediaPosts(supabase: DBClient): Promise<Result<MediaPost[]>> {
    try {
        const [postsRes, hiddenRes] = await Promise.all([
            findAllMediaPosts(supabase),
            findHiddenResultsPostIds(supabase),
        ])
        if (!postsRes.ok) {
            logger.error({ error: postsRes.error }, 'Failed to fetch media posts')
            return postsRes
        }
        if (!hiddenRes.ok) {
            logger.error({ error: hiddenRes.error }, 'Failed to fetch hidden results posts')
            return hiddenRes
        }
        const hidden = new Set(hiddenRes.value)
        return Ok(postsRes.value.filter(p => !hidden.has(p.id)))
    } catch (error) {
        return Err(serializeError(error))
    }
}
