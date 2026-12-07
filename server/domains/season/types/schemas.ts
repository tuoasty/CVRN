import {z} from "zod"

export const SeasonIdSchema = z.object({
    seasonId: z.uuid(),
})
export type SeasonIdInput = z.infer<typeof SeasonIdSchema>

export const SeasonSlugRegionSchema = z.object({
    slug: z.string().min(1),
    regionId: z.uuid(),
})
export type SeasonSlugRegionInput = z.infer<typeof SeasonSlugRegionSchema>
export const LeagueTypeEnum = z.enum(['main', 'side']);

export const SeasonNumberQuerySchema = z.object({
    season: z.union([z.literal("current"), z.coerce.number().int().min(1)]),
})
export type SeasonNumberQueryInput = z.infer<typeof SeasonNumberQuerySchema>

export const CreateSeasonSchema = z.object({
    name: z.string().min(1, "Name is required"),
    regionId: z.uuid("Invalid region"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().nullable().optional(),
    slug: z.string().min(1, "Slug is required"),
    seasonNumber: z.coerce.number().int().min(1, "Season number is required"),
    leagueType: LeagueTypeEnum.default('main'),
    theme: z.string().nullable().optional(),
    maxPlayers: z.coerce.number().int().min(3).default(18),
    playoffConfigId: z.uuid("Invalid playoff config").nullable().optional()
})
export type CreateSeasonSchemaInput = z.infer<typeof CreateSeasonSchema>

export const UpdateSeasonSchema = z.object({
    seasonId: z.uuid(),
    name: z.string().min(1).optional(),
    startDate: z.string().optional(),
    endDate: z.string().nullable().optional(),
    slug: z.string().min(1).optional(),
    seasonNumber: z.coerce.number().int().min(1).optional(),
    leagueType: LeagueTypeEnum.optional(),
    theme: z.string().nullable().optional(),
    maxPlayers: z.coerce.number().int().min(3).optional(),
    playoffConfigId: z.uuid("Invalid playoff config").nullable().optional(),
    standingsHidden: z.boolean().optional()
})
export type UpdateSeasonSchemaInput = z.infer<typeof UpdateSeasonSchema>

export const UpsertSeasonPodiumSlotSchema = z.object({
    seasonId: z.uuid(),
    place: z.number().int().min(1).max(8),
    teamId: z.uuid(),
    isOverride: z.boolean().default(false),
    notes: z.string().nullable().optional(),
})
export type UpsertSeasonPodiumSlotInput = z.infer<typeof UpsertSeasonPodiumSlotSchema>

export const DeleteSeasonPodiumSlotSchema = z.object({
    seasonId: z.uuid(),
    teamId: z.uuid(),
})
export type DeleteSeasonPodiumSlotInput = z.infer<typeof DeleteSeasonPodiumSlotSchema>

export const DeriveSeasonPodiumSchema = z.object({
    seasonId: z.uuid(),
})
export type DeriveSeasonPodiumInput = z.infer<typeof DeriveSeasonPodiumSchema>

export const AwardCategoryEnum = z.enum(["individual_winners", "all_star", "first_team", "staff_team", "champion_roster"]);
export type AwardCategory = z.infer<typeof AwardCategoryEnum>;

export const AllStarTeamCodeEnum = z.enum(["A", "B"]);
export type AllStarTeamCode = z.infer<typeof AllStarTeamCodeEnum>;

export const AllStarSlotEnum = z.enum(["starter", "sub"]);
export type AllStarSlot = z.infer<typeof AllStarSlotEnum>;

export const UpsertSeasonAwardSchema = z.object({
    seasonId: z.uuid(),
    playerId: z.uuid(),
    awardName: z.string().min(1, "Award name is required"),
    category: AwardCategoryEnum,
})
export type UpsertSeasonAwardInput = z.infer<typeof UpsertSeasonAwardSchema>

export const DeleteSeasonAwardSchema = z.object({
    awardId: z.uuid(),
})
export type DeleteSeasonAwardInput = z.infer<typeof DeleteSeasonAwardSchema>

export const BatchUpsertSeasonAwardsSchema = z.object({
    seasonId: z.uuid(),
    awards: z.array(z.object({
        playerId: z.uuid(),
        awardName: z.string().min(1, "Award name is required"),
        category: AwardCategoryEnum,
        allStarTeam: AllStarTeamCodeEnum.optional(),
        allStarSlot: AllStarSlotEnum.optional(),
    }).refine(
        a => a.category === "all_star"
            ? a.allStarTeam != null && a.allStarSlot != null
            : a.allStarTeam == null && a.allStarSlot == null,
        {message: "All-Star awards need a team and a slot; other categories must not have them"}
    )).min(1, "Add at least one award"),
})
export type BatchUpsertSeasonAwardsInput = z.infer<typeof BatchUpsertSeasonAwardsSchema>

export const SetAllStarCaptainSchema = z.object({
    awardId: z.uuid(),
    isCaptain: z.boolean(),
})
export type SetAllStarCaptainInput = z.infer<typeof SetAllStarCaptainSchema>

export const UpsertSeasonAllStarTeamNameSchema = z.object({
    seasonId: z.uuid(),
    code: AllStarTeamCodeEnum,
    name: z.string().trim().min(1, "Team name is required").max(40, "Team name is too long"),
})
export type UpsertSeasonAllStarTeamNameInput = z.infer<typeof UpsertSeasonAllStarTeamNameSchema>

export const UpdateSeasonAwardSchema = z.object({
    awardId: z.uuid(),
    awardName: z.string().min(1, "Award name is required"),
    playerId: z.uuid().optional(),
})
export type UpdateSeasonAwardInput = z.infer<typeof UpdateSeasonAwardSchema>

export const AwardNameSuggestionsSchema = z.object({
    category: AwardCategoryEnum,
})
export type AwardNameSuggestionsInput = z.infer<typeof AwardNameSuggestionsSchema>

export const AddAwardNameSchema = z.object({
    name: z.string().trim().min(1, "Award name is required").max(60, "Award name is too long"),
})
export type AddAwardNameInput = z.infer<typeof AddAwardNameSchema>

export const ReorderSeasonAwardsSchema = z.object({
    updates: z.array(z.object({
        id: z.uuid(),
        sortOrder: z.number().int().min(0),
    })).min(1),
})
export type ReorderSeasonAwardsInput = z.infer<typeof ReorderSeasonAwardsSchema>

export const ChampionArchiveEntrySchema = z.object({
    captain: z.string().nullable(),
    vice_capt: z.string().nullable(),
    court_cap: z.string().nullable(),
    members: z.array(z.string()),
})
export type ChampionArchiveEntry = z.infer<typeof ChampionArchiveEntrySchema>

export const ChampionArchiveResponseSchema = z.record(z.string(), ChampionArchiveEntrySchema)
export type ChampionArchiveResponse = z.infer<typeof ChampionArchiveResponseSchema>
