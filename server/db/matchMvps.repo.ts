import { DBClient } from '@/shared/types/db'
import { Err, Ok, Result } from '@/shared/types/result'
import { serializeError } from '@/server/utils/serializeableError'
import type { MatchMvp } from '@/server/domains/match/types'

const MVP_SELECT = 'match_id, player_id, team_id, player:players(username, display_name, avatar_url)'

type MvpRow = {
    match_id: string
    player_id: string
    team_id: string
    player: { username: string | null; display_name: string | null; avatar_url: string | null } | null
}

function toMatchMvp(row: MvpRow): MatchMvp {
    return {
        matchId: row.match_id,
        playerId: row.player_id,
        teamId: row.team_id,
        name: row.player?.display_name || row.player?.username || 'Unknown',
        username: row.player?.username ?? null,
        avatarUrl: row.player?.avatar_url ?? null,
    }
}

export async function findMatchMvp(supabase: DBClient, matchId: string): Promise<Result<MatchMvp | null>> {
    const { data, error } = await supabase
        .from('match_mvps')
        .select(MVP_SELECT)
        .eq('match_id', matchId)
        .maybeSingle()
    if (error) return Err(serializeError(error, 'DB_ERROR'))
    return Ok(data ? toMatchMvp(data as unknown as MvpRow) : null)
}

export async function findMatchMvpsByMatchIds(supabase: DBClient, matchIds: string[]): Promise<Result<MatchMvp[]>> {
    if (matchIds.length === 0) return Ok([])
    const { data, error } = await supabase
        .from('match_mvps')
        .select(MVP_SELECT)
        .in('match_id', matchIds)
    if (error) return Err(serializeError(error, 'DB_ERROR'))
    return Ok(((data ?? []) as unknown as MvpRow[]).map(toMatchMvp))
}

export async function findMatchMvpsBySeasonId(supabase: DBClient, seasonId: string): Promise<Result<MatchMvp[]>> {
    const { data, error } = await supabase
        .from('match_mvps')
        .select(`${MVP_SELECT}, match:matches!inner(season_id)`)
        .eq('match.season_id', seasonId)
    if (error) return Err(serializeError(error, 'DB_ERROR'))
    return Ok(((data ?? []) as unknown as MvpRow[]).map(toMatchMvp))
}

export async function upsertMatchMvp(
    supabase: DBClient,
    p: { matchId: string; playerId: string; teamId: string },
): Promise<Result<MatchMvp>> {
    const { data, error } = await supabase
        .from('match_mvps')
        .upsert(
            { match_id: p.matchId, player_id: p.playerId, team_id: p.teamId, updated_at: new Date().toISOString() },
            { onConflict: 'match_id' },
        )
        .select(MVP_SELECT)
        .single()
    if (error) return Err(serializeError(error, 'DB_ERROR'))
    return Ok(toMatchMvp(data as unknown as MvpRow))
}
