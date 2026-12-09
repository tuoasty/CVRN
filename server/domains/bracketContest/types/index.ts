import type {z} from "zod";
import type {PredictionStats} from "@/shared/bracketContest/predictionStats";
import type {
    GetBracketContestBoardSchema,
    GetBracketContestCountsSchema,
    GetBracketContestEntrySchema,
    GetMyBracketContestSchema,
    PublishBracketContestSchema,
    SaveBracketContestSchema,
    SetBracketContestCloseSchema,
} from "./schemas";

export type GetBracketContestEntryInput = z.infer<typeof GetBracketContestEntrySchema>;
export type GetBracketContestBoardInput = z.infer<typeof GetBracketContestBoardSchema>;
export type SetBracketContestCloseInput = z.infer<typeof SetBracketContestCloseSchema>;
export type GetMyBracketContestInput = z.infer<typeof GetMyBracketContestSchema>;
export type PublishBracketContestInput = z.infer<typeof PublishBracketContestSchema>;
export type SaveBracketContestInput = z.infer<typeof SaveBracketContestSchema>;
export type GetBracketContestCountsInput = z.infer<typeof GetBracketContestCountsSchema>;

export type BracketContestEntryStatus = "draft" | "published";

export interface MyBracketContest {
    id: string;
    status: BracketContestEntryStatus;
    updatedAt: string;
    picks: Record<string, string>;
}

export interface BracketContestCounts {
    published: number;
    drafts: number;
}

export interface BracketContestBoardRow {
    entryId: string;
    displayName: string;
    username: string | null;
    avatarUrl: string | null;
    defaultAvatarIndex: number;
    points: number;
    correct: number;
    decided: number;
    rank: number;
}

export interface BracketContestEntry {
    row: BracketContestBoardRow;
    entries: number;
    picks: Record<string, string>;
}

export interface BracketContestBoard {
    max: number;
    nodeCount: number;
    rows: BracketContestBoardRow[];
    stats: PredictionStats;
}

export {
    GetBracketContestBoardSchema,
    GetBracketContestCountsSchema,
    GetBracketContestEntrySchema,
    GetMyBracketContestSchema,
    PublishBracketContestSchema,
    SaveBracketContestSchema,
    SetBracketContestCloseSchema,
} from "./schemas";
