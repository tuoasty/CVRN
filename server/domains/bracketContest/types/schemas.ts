import {z} from "zod";

export const SetBracketContestCloseSchema = z.object({
    seasonId: z.uuid(),
    closesAt: z.iso.datetime({offset: true}).nullable(),
});
