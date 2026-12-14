import { useMemo } from 'react'
import useSWR, { mutate as globalMutate } from 'swr'
import { getMatchResultCandidatesAction, getSeasonMatchMvpsAction } from '@/app/actions/match.actions'
import type { MatchMvp, MatchResultTeam } from '@/server/domains/match'

const MVPS_KEY = 'match-mvps'
const CANDIDATES_KEY = 'match-result-candidates'

async function fetchSeasonMvps([, seasonId]: [string, string]): Promise<MatchMvp[]> {
    const result = await getSeasonMatchMvpsAction({ seasonId })
    if (!result.ok) throw new Error(result.error.message)
    return result.value
}

async function fetchCandidates([, matchId]: [string, string]): Promise<MatchResultTeam[]> {
    const result = await getMatchResultCandidatesAction({ matchId })
    if (!result.ok) throw new Error(result.error.message)
    return result.value
}

export function useSeasonMatchMvps(seasonId: string | null) {
    const { data } = useSWR(seasonId ? [MVPS_KEY, seasonId] : null, fetchSeasonMvps)
    const mvpByMatch = useMemo(() => new Map((data ?? []).map(m => [m.matchId, m])), [data])
    return { mvpByMatch }
}

export function useMatchResultCandidates(matchId: string | null) {
    const { data, error, isLoading } = useSWR(matchId ? [CANDIDATES_KEY, matchId] : null, fetchCandidates)
    return {
        teams: data ?? [],
        isLoading,
        error: error instanceof Error ? error.message : error ? String(error) : null,
    }
}

export function mutateMatchMvps() {
    return globalMutate(key => Array.isArray(key) && key[0] === MVPS_KEY)
}
