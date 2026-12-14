import { z } from "zod"

export const CreateMediaFormSchema = z.object({
    type:        z.enum(['gfx', 'video', 'clip', 'totw', 'potw', 'champion', 'feature']),
    title:       z.string(),
    description: z.string().optional(),
    videoUrl:    z.string().url('Invalid URL').optional().or(z.literal('')),
    authorId:    z.string().uuid().optional().or(z.literal('')),
    matchId:     z.string().uuid().optional().or(z.literal('')),
    teamId:      z.string().uuid().optional().or(z.literal('')),
    playerId:    z.string().uuid().optional().or(z.literal('')),
    seasonId:    z.string().uuid().optional().or(z.literal('')),
    roundKey:    z.string().optional().or(z.literal('')),
})
export type CreateMediaFormInput = z.infer<typeof CreateMediaFormSchema>

export const MediaPostIdSchema = z.object({ postId: z.string().uuid() })
export type MediaPostIdInput = z.infer<typeof MediaPostIdSchema>

export const UpdateMediaPostSchema = z.object({
    postId:      z.string().uuid(),
    title:       z.string().min(1).optional(),
    description: z.string().nullable().optional(),
    authorId:    z.string().uuid().nullable().optional(),
})
export type UpdateMediaPostInput = z.infer<typeof UpdateMediaPostSchema>

export const AssignMediaToMatchSchema = z.object({
    postId:  z.string().uuid(),
    matchId: z.string().uuid().nullable(),
})
export type AssignMediaToMatchInput = z.infer<typeof AssignMediaToMatchSchema>

export const GetAllMediaSchema = z.object({
    type:     z.enum(['gfx', 'video', 'news', 'recap', 'clip', 'totw', 'potw', 'champion', 'feature', 'results']).optional(),
    matchId:  z.string().uuid().optional(),
    teamId:   z.string().uuid().optional(),
    playerId: z.string().uuid().optional(),
    seasonId: z.string().uuid().optional(),
})
export type GetAllMediaInput = z.infer<typeof GetAllMediaSchema>

export const MEDIA_FILTER_TYPES = ['all', 'videos', 'features', 'gfx', 'clips'] as const
export type MediaFilterType = typeof MEDIA_FILTER_TYPES[number]

export const GetPagedMediaSchema = z.object({
    filter:   z.enum(MEDIA_FILTER_TYPES).default('all'),
    page:     z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(50).default(12),
    search:   z.string().optional(),
})
export type GetPagedMediaInput = z.infer<typeof GetPagedMediaSchema>
