import {mutate as globalMutate} from 'swr';
import {setBracketContestCloseAction} from '@/app/actions/bracketContest.actions';
import {Ok, Result} from '@/shared/types/result';
import {SerializableError} from '@/server/utils/serializeableError';

export async function saveBracketContestClose(seasonId: string, closesAt: string | null): Promise<Result<true, SerializableError>> {
    const result = await setBracketContestCloseAction({seasonId, closesAt});
    if (!result.ok) return result;
    await globalMutate('seasons');
    return Ok(true);
}
