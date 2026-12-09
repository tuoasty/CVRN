import useSWR, {mutate as globalMutate} from 'swr';
import {
    getAdminBracketContestBoardAction,
    getAdminBracketContestEntryAction,
    getBracketContestBoardAction,
    getBracketContestCountsAction,
    getBracketContestEntryAction,
    getMyBracketContestAction,
    publishBracketContestAction,
    saveBracketContestAction,
    setBracketContestCloseAction,
} from '@/app/actions/bracketContest.actions';
import {Ok, Result} from '@/shared/types/result';
import {SerializableError} from '@/server/utils/serializeableError';
import type {BracketContestBoard, BracketContestCounts, BracketContestEntry, MyBracketContest} from '@/server/domains/bracketContest';
import type {Picks} from '@/shared/bracketContest/pickGraph';

export async function saveBracketContestClose(seasonId: string, closesAt: string | null): Promise<Result<true, SerializableError>> {
    const result = await setBracketContestCloseAction({seasonId, closesAt});
    if (!result.ok) return result;
    await globalMutate('seasons');
    return Ok(true);
}

function myBracketKey(seasonId: string) {
    return ['my-bracket-contest', seasonId] as const;
}

async function fetchMyBracket([, seasonId]: readonly [string, string]): Promise<MyBracketContest | null> {
    const result = await getMyBracketContestAction({seasonId});
    if (!result.ok) throw new Error(result.error.message);
    return result.value;
}

export function useMyBracketContest(seasonId: string, enabled: boolean) {
    const {data, error, isLoading, mutate} = useSWR(enabled ? myBracketKey(seasonId) : null, fetchMyBracket, {
        revalidateOnFocus: false,
    });
    return {
        entry: data ?? null,
        loaded: data !== undefined,
        isLoading: enabled && isLoading,
        error: error?.message ?? null,
        mutate,
    };
}

export async function saveMyBracketContest(
    seasonId: string,
    picks: Picks,
    publish: boolean,
): Promise<Result<MyBracketContest, SerializableError>> {
    const result = await saveBracketContestAction({
        seasonId,
        picks: Object.entries(picks).map(([bracketId, teamId]) => ({bracketId, teamId})),
        publish,
    });
    if (!result.ok) return result;
    await globalMutate(myBracketKey(seasonId), result.value, {revalidate: false});
    return result;
}

export async function publishMyBracketDraft(seasonId: string): Promise<Result<MyBracketContest, SerializableError>> {
    const result = await publishBracketContestAction({seasonId});
    if (!result.ok) return result;
    await globalMutate(myBracketKey(seasonId), result.value, {revalidate: false});
    return result;
}

async function fetchContestCounts([, seasonId]: readonly [string, string]): Promise<BracketContestCounts> {
    const result = await getBracketContestCountsAction({seasonId});
    if (!result.ok) throw new Error(result.error.message);
    return result.value;
}

export function useBracketContestCounts(seasonId: string | null, enabled: boolean) {
    const {data, error} = useSWR(
        enabled && seasonId ? (['bracket-contest-counts', seasonId] as const) : null,
        fetchContestCounts,
        {revalidateOnFocus: false, revalidateOnMount: true, dedupingInterval: 0},
    );
    return {counts: data ?? null, error: error?.message ?? null};
}

class BoardError extends Error {
    constructor(message: string, readonly code: string | undefined) {
        super(message);
    }
}

async function fetchBoard([key, seasonId]: readonly [string, string]): Promise<BracketContestBoard> {
    const action = key === 'admin-bracket-contest-board' ? getAdminBracketContestBoardAction : getBracketContestBoardAction;
    const result = await action({seasonId});
    if (!result.ok) throw new BoardError(result.error.message, result.error.code);
    return result.value;
}

export function useBracketContestBoard(seasonId: string, enabled: boolean, admin = false) {
    const {data, error, isLoading, mutate} = useSWR<BracketContestBoard, BoardError>(
        enabled ? ([admin ? 'admin-bracket-contest-board' : 'bracket-contest-board', seasonId] as const) : null,
        fetchBoard,
        {revalidateOnFocus: true},
    );
    return {
        board: data ?? null,
        isLoading: enabled && isLoading,
        notClosed: error?.code === 'CONFLICT',
        error: error && error.code !== 'CONFLICT' ? error.message : null,
        retry: () => void mutate(),
    };
}

async function fetchEntry([key, seasonId, entryId]: readonly [string, string, string]): Promise<BracketContestEntry> {
    const action = key === 'admin-bracket-contest-entry' ? getAdminBracketContestEntryAction : getBracketContestEntryAction;
    const result = await action({seasonId, entryId});
    if (!result.ok) throw new BoardError(result.error.message, result.error.code);
    return result.value;
}

export function useBracketContestEntry(seasonId: string, entryId: string, admin = false) {
    const {data, error, isLoading, mutate} = useSWR<BracketContestEntry, BoardError>(
        [admin ? 'admin-bracket-contest-entry' : 'bracket-contest-entry', seasonId, entryId] as const,
        fetchEntry,
        {shouldRetryOnError: false, revalidateOnFocus: false, revalidateOnReconnect: false},
    );
    const code = error?.code;
    const notClosed = code === 'CONFLICT';
    const notPublic = code === 'NOT_FOUND';
    return {
        entry: notClosed || notPublic ? null : data ?? null,
        isLoading,
        notClosed,
        notPublic,
        error: error && !notClosed && !notPublic ? error.message : null,
        retry: () => void mutate(),
    };
}
