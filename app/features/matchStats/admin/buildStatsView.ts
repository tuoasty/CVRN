import {PLAYOFF_ROUNDS} from "@/server/domains/playoff/types/schemas";
import {roundLabelLong} from "@/app/utils/playoffRounds";
import type {PlayoffMatchStatRow} from "@/server/domains/matchStats";

export type StatsStep = "synced" | "ready" | "no_sheet" | "awaiting" | "upcoming" | "forfeit";

export type StatsSectionKey = "upper" | "lower" | "finals";

export interface StatsRowModel {
    match: PlayoffMatchStatRow;
    step: StatsStep;
    roundLabel: string;
}

export interface StatsRound {
    round: string;
    label: string;
    rows: StatsRowModel[];
}

export interface StatsSection {
    key: StatsSectionKey;
    label: string;
    rounds: StatsRound[];
}

export interface StatsView {
    all: StatsSection[];
    pending: StatsSection[];
    upcoming: StatsRowModel[];
    pendingCount: number;
    totalCount: number;
}

const FINALS_ROUNDS = new Set(["third_place", "final", "grand_final", "bracket_reset"]);
const SECTION_ORDER: StatsSectionKey[] = ["upper", "lower", "finals"];
const PENDING_STEPS = new Set<StatsStep>(["ready", "no_sheet", "awaiting"]);
const ROUND_INDEX = new Map<string, number>(PLAYOFF_ROUNDS.map((r, i) => [r, i]));

export function sectionOf(round: string | null): StatsSectionKey {
    if (round && FINALS_ROUNDS.has(round)) return "finals";
    if (round?.startsWith("losers_")) return "lower";
    return "upper";
}

export function stepOf(match: PlayoffMatchStatRow): StatsStep {
    if (match.status === "completed") {
        if (match.isForfeit) return "forfeit";
        if (match.synced) return "synced";
        return match.configId ? "ready" : "no_sheet";
    }
    return match.homeTeamId && match.awayTeamId ? "awaiting" : "upcoming";
}

function resetUnneeded(matches: PlayoffMatchStatRow[]): boolean {
    const gf = matches.find(m => m.round === "grand_final");
    return !!gf && gf.status === "completed" && (gf.homeSets ?? 0) > (gf.awaySets ?? 0);
}

function compareMatches(a: PlayoffMatchStatRow, b: PlayoffMatchStatRow): number {
    const round = (ROUND_INDEX.get(a.round ?? "") ?? Infinity) - (ROUND_INDEX.get(b.round ?? "") ?? Infinity);
    if (round !== 0 && !Number.isNaN(round)) return round;
    const order = (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity);
    if (order !== 0 && !Number.isNaN(order)) return order;
    const code = (a.matchCode ?? "").localeCompare(b.matchCode ?? "", undefined, {numeric: true});
    if (code !== 0) return code;
    return (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? "");
}

function group(rows: StatsRowModel[], hasLower: boolean): StatsSection[] {
    const sections: StatsSection[] = [];
    for (const key of SECTION_ORDER) {
        const inSection = rows.filter(r => sectionOf(r.match.round) === key);
        if (inSection.length === 0) continue;
        const rounds: StatsRound[] = [];
        for (const row of inSection) {
            const round = row.match.round ?? "";
            const last = rounds[rounds.length - 1];
            if (last && last.round === round) last.rows.push(row);
            else rounds.push({round, label: row.roundLabel, rows: [row]});
        }
        const label = key === "finals" ? "Finals" : key === "lower" ? "Lower bracket" : hasLower ? "Upper bracket" : "Bracket";
        sections.push({key, label, rounds});
    }
    return sections;
}

export function buildStatsView(matches: PlayoffMatchStatRow[]): StatsView {
    const dropReset = resetUnneeded(matches);
    const rows: StatsRowModel[] = matches
        .filter(m => !(dropReset && m.round === "bracket_reset"))
        .sort(compareMatches)
        .map(match => ({
            match,
            step: stepOf(match),
            roundLabel: match.round ? roundLabelLong(match.round) : "Playoffs",
        }));

    const hasLower = rows.some(r => sectionOf(r.match.round) === "lower");
    const pendingRows = rows.filter(r => PENDING_STEPS.has(r.step));

    return {
        all: group(rows, hasLower),
        pending: group(pendingRows, hasLower),
        upcoming: rows.filter(r => r.step === "upcoming"),
        pendingCount: pendingRows.length,
        totalCount: rows.length,
    };
}
