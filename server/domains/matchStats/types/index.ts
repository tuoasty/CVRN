export interface PlayoffMatchStatRow {
    matchId: string;
    matchCode: string | null;
    round: string | null;
    displayOrder: number | null;
    status: string;
    homeTeamId: string | null;
    awayTeamId: string | null;
    homeSets: number | null;
    awaySets: number | null;
    isForfeit: boolean;
    scheduledAt: string | null;
    configId: string | null;
    sheetId: string | null;
    synced: boolean;
    playerCount: number;
}

export type {SaveMatchSheetConfigInput} from "./schemas";
export {SaveMatchSheetConfigSchema} from "./schemas";
