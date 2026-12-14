import {z} from "zod"

export const CreateMatchSchema = z.object({
    homeId: z.uuid(),
    awayId: z.uuid(),
    scheduledDate: z.string().optional(),
    scheduledTime: z.string().optional(),
    timezone: z.string().optional(),
})
export type CreateMatchInput = z.infer<typeof CreateMatchSchema>

export const CreateMatchesSchema = z.object({
    seasonId: z.uuid(),
    week: z.number().int().positive(),
    defaultScheduledDate: z.string().optional(),
    defaultScheduledTime: z.string().optional(),
    defaultTimezone: z.string().optional(),
    matches: z.array(CreateMatchSchema),
})
export type CreateMatchesInput = z.infer<typeof CreateMatchesSchema>

export const CompleteMatchSchema = z.object({
    matchId: z.uuid(),
    sets: z.array(z.object({
        setNumber: z.number().int().positive(),
        homeScore: z.number().int().nonnegative(),
        awayScore: z.number().int().nonnegative(),
    })),
    scheduledDate: z.string().nullish(),
    scheduledTime: z.string().nullish(),
    timezone: z.string().nullish(),
    isForfeit: z.boolean().optional(),
    forfeitingTeam: z.enum(["home", "away"]).optional(),
})
export type CompleteMatchInput = z.infer<typeof CompleteMatchSchema>

export const VoidMatchSchema = z.object({
    matchId: z.uuid(),
})
export type VoidMatchInput = z.infer<typeof VoidMatchSchema>

export const UpdateMatchScheduleSchema = z.object({
    matchId: z.uuid(),
    scheduledDate: z.string().nullish(),
    scheduledTime: z.string().nullish(),
    timezone: z.string().nullish(),
})
export type UpdateMatchScheduleInput = z.infer<typeof UpdateMatchScheduleSchema>

export const MatchIdSchema = z.object({
    matchId: z.uuid(),
})
export type MatchIdInput = z.infer<typeof MatchIdSchema>

export const MatchSetsSchema = z.object({
    matchId: z.uuid(),
})
export type MatchSetsInput = z.infer<typeof MatchSetsSchema>

export const SeasonWeekSchema = z.object({
    seasonId: z.uuid(),
    week: z.number().int().positive(),
})
export type SeasonWeekInput = z.infer<typeof SeasonWeekSchema>

export const SaveMatchResultSchema = z.object({
    matchId: z.uuid(),
    playerId: z.uuid(),
    title: z.string().trim().optional(),
    authorId: z.uuid().optional(),
    postId: z.uuid().optional(),
})
export type SaveMatchResultInput = z.infer<typeof SaveMatchResultSchema>

export const SeasonIdSchema = z.object({
    seasonId: z.uuid(),
})
export type SeasonIdInput = z.infer<typeof SeasonIdSchema>
