import type {z} from "zod";
import type {
    GetBracketContestCountsSchema,
    GetMyBracketContestSchema,
    SaveBracketContestSchema,
    SetBracketContestCloseSchema,
} from "./schemas";

export type SetBracketContestCloseInput = z.infer<typeof SetBracketContestCloseSchema>;
export type GetMyBracketContestInput = z.infer<typeof GetMyBracketContestSchema>;
export type SaveBracketContestInput = z.infer<typeof SaveBracketContestSchema>;
export type GetBracketContestCountsInput = z.infer<typeof GetBracketContestCountsSchema>;

export type BracketContestEntryStatus = "draft" | "published";

export interface MyBracketContest {
    status: BracketContestEntryStatus;
    updatedAt: string;
    picks: Record<string, string>;
}

export interface BracketContestCounts {
    published: number;
    drafts: number;
}

export {
    GetBracketContestCountsSchema,
    GetMyBracketContestSchema,
    SaveBracketContestSchema,
    SetBracketContestCloseSchema,
} from "./schemas";
