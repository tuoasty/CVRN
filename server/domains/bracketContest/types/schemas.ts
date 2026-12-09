import {z} from "zod";

export const SetBracketContestCloseSchema = z.object({
    seasonId: z.uuid(),
    closesAt: z.iso.datetime({offset: true}).nullable(),
});

export const GetMyBracketContestSchema = z.object({
    seasonId: z.uuid(),
});

export const GetBracketContestBoardSchema = z.object({
    seasonId: z.uuid(),
});

export const GetBracketContestEntrySchema = z.object({
    seasonId: z.uuid(),
    entryId: z.uuid(),
});

export const GetBracketContestCountsSchema = z.object({
    seasonId: z.uuid(),
});

export const PublishBracketContestSchema = z.object({
    seasonId: z.uuid(),
});

export const SaveBracketContestSchema = z.object({
    seasonId: z.uuid(),
    picks: z
        .array(z.object({bracketId: z.uuid(), teamId: z.uuid()}))
        .max(128)
        .refine((picks) => new Set(picks.map((p) => p.bracketId)).size === picks.length, "Each match can only have one pick."),
    publish: z.boolean(),
});
