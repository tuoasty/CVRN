import type {z} from "zod";
import type {SetBracketContestCloseSchema} from "./schemas";

export type SetBracketContestCloseInput = z.infer<typeof SetBracketContestCloseSchema>;

export {SetBracketContestCloseSchema} from "./schemas";
