import type {z} from "zod";
import type {GetMyBracketContestSchema, SaveBracketContestSchema, SetBracketContestCloseSchema} from "./schemas";

export type SetBracketContestCloseInput = z.infer<typeof SetBracketContestCloseSchema>;
export type GetMyBracketContestInput = z.infer<typeof GetMyBracketContestSchema>;
export type SaveBracketContestInput = z.infer<typeof SaveBracketContestSchema>;

export type BracketContestEntryStatus = "draft" | "published";

export interface MyBracketContest {
    status: BracketContestEntryStatus;
    updatedAt: string;
    picks: Record<string, string>;
}

export {GetMyBracketContestSchema, SaveBracketContestSchema, SetBracketContestCloseSchema} from "./schemas";
