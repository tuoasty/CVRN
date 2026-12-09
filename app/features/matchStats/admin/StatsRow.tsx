"use client";

import Link from "next/link";
import {Eraser, Trash2} from "lucide-react";
import {cn} from "@/lib/utils";
import {Button} from "@/app/components/ui/button";
import {TodayText} from "@/app/components/ui/TodayText";
import {TeamMark} from "@/app/(public)/home/sections/TeamMark";
import {buildAdminMatchHref} from "@/app/utils/matchDetailHref";
import type {PlayoffMatchStatRow} from "@/server/domains/matchStats";
import type {StatsRowModel} from "./buildStatsView";

export interface StatsTeam {
    id: string;
    name: string;
    logoUrl: string | null;
    logoBgRemoved: boolean;
}

export interface StatsRowHandlers {
    onAdd: (match: PlayoffMatchStatRow) => void;
    onSync: (match: PlayoffMatchStatRow) => void;
    onClear: (match: PlayoffMatchStatRow) => void;
    onRemove: (match: PlayoffMatchStatRow) => void;
}

const GRID = "sm:grid-cols-[56px_minmax(0,1fr)_56px_minmax(0,1fr)_216px_168px]";
const GRID_UPCOMING = "sm:grid-cols-[56px_140px_minmax(0,1fr)_56px_minmax(0,1fr)_168px]";

type Props = {
    row: StatsRowModel;
    home: StatsTeam | null;
    away: StatsTeam | null;
    timeZone: string;
    today: string;
    showRound?: boolean;
    handlers: StatsRowHandlers;
};

function dayKey(iso: string, timeZone: string): string {
    return new Intl.DateTimeFormat("en-CA", {timeZone, year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date(iso));
}

function dayLabel(iso: string, timeZone: string): string {
    return new Intl.DateTimeFormat("en-GB", {timeZone, weekday: "short", day: "numeric", month: "short"}).format(new Date(iso));
}

export function todayKey(timeZone: string): string {
    return dayKey(new Date().toISOString(), timeZone);
}

function Team({team, side, lost}: {team: StatsTeam | null; side: "home" | "away"; lost: boolean}) {
    const name = (
        <span className={cn("truncate text-sm", !team || lost ? "font-medium text-muted-foreground" : "font-semibold text-foreground")}>
            {team?.name ?? "TBD"}
        </span>
    );
    const mark = <TeamMark team={{id: team?.id ?? "tbd", name: team?.name ?? "TBD", logoUrl: team?.logoUrl ?? null, logoBgRemoved: team?.logoBgRemoved ?? false, href: null}} size={24} />;
    return (
        <span className={cn("flex min-w-0 items-center gap-2.5", side === "home" && "sm:justify-end")}>
            {side === "home" ? <><span className="sm:hidden">{mark}</span>{name}<span className="hidden sm:block">{mark}</span></> : <>{mark}{name}</>}
        </span>
    );
}

function Score({match}: {match: PlayoffMatchStatRow}) {
    if (match.status !== "completed") return <span className="text-center text-xs text-muted-foreground">vs</span>;
    const home = match.homeSets ?? 0;
    const away = match.awaySets ?? 0;
    return (
        <span className="text-center font-mono text-base font-semibold tabular-nums">
            <span className={cn(home < away && "font-normal text-muted-foreground")}>{home}</span>
            <span className="font-normal text-muted-foreground">–</span>
            <span className={cn(away < home && "font-normal text-muted-foreground")}>{away}</span>
        </span>
    );
}

function Status({row, timeZone, today}: {row: StatsRowModel; timeZone: string; today: string}) {
    const {match, step} = row;
    if (step === "synced") {
        return (
            <span className="text-xs">
                <span className="font-medium text-success">Synced</span>
                <span className="text-muted-foreground"> · {match.playerCount} {match.playerCount === 1 ? "player" : "players"}</span>
            </span>
        );
    }
    if (step === "ready") return <span className="text-xs text-muted-foreground">Ready to sync</span>;
    if (step === "no_sheet") return <span className="text-xs text-muted-foreground">No sheet</span>;
    if (step === "forfeit") return <span className="text-xs text-muted-foreground">Forfeit</span>;
    if (match.round === "bracket_reset" && !match.scheduledAt) return <span className="text-xs text-muted-foreground">Only if needed</span>;
    const prefix = step === "awaiting" ? "Awaiting result" : null;
    if (!match.scheduledAt) return <span className="text-xs text-muted-foreground">{prefix ?? "Not scheduled"}</span>;
    const isToday = dayKey(match.scheduledAt, timeZone) === today;
    const date = <TodayText active={isToday}>{isToday ? "Today" : dayLabel(match.scheduledAt, timeZone)}</TodayText>;
    return <span className="text-xs text-muted-foreground">{prefix ? <>{prefix} · {date}</> : date}</span>;
}

function Actions({row, handlers}: {row: StatsRowModel; handlers: StatsRowHandlers}) {
    const {match, step} = row;
    const label = match.matchCode ?? row.roundLabel;
    if (step === "no_sheet") {
        return <Button variant="outline" size="sm" onClick={() => handlers.onAdd(match)}>Add sheet</Button>;
    }
    if (step !== "ready" && step !== "synced") return null;
    return (
        <>
            {step === "ready" ? (
                <Button size="sm" onClick={() => handlers.onSync(match)}>Sync</Button>
            ) : (
                <Button variant="outline" size="sm" onClick={() => handlers.onSync(match)}>Re-sync</Button>
            )}
            {step === "synced" && (
                <Button variant="ghost" size="icon-sm" aria-label={`Clear stats for ${label}`} title="Clear stats" onClick={() => handlers.onClear(match)}>
                    <Eraser aria-hidden className="h-4 w-4" />
                </Button>
            )}
            <Button variant="ghost" size="icon-sm" aria-label={`Remove stats sheet for ${label}`} title="Remove sheet" onClick={() => handlers.onRemove(match)}>
                <Trash2 aria-hidden className="h-4 w-4" />
            </Button>
        </>
    );
}

export function StatsRow({row, home, away, timeZone, today, showRound = false, handlers}: Props) {
    const {match} = row;
    const completed = match.status === "completed";
    const homeLost = completed && (match.homeSets ?? 0) < (match.awaySets ?? 0);
    const awayLost = completed && (match.awaySets ?? 0) < (match.homeSets ?? 0);
    const href = row.step === "synced" ? buildAdminMatchHref(match.matchId) : null;
    const code = <span className="font-mono text-xs tabular-nums text-muted-foreground">{match.matchCode ?? ""}</span>;
    const actions = <Actions row={row} handlers={handlers} />;

    return (
        <div className="group/row relative transition-colors duration-150 hover:bg-muted/30 motion-reduce:transition-none">
            {href && (
                <Link
                    href={href}
                    aria-label={`Box score, ${home?.name ?? "TBD"} vs ${away?.name ?? "TBD"}, ${row.roundLabel}`}
                    className="absolute inset-0 z-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
                />
            )}
            <div className={cn("pointer-events-none hidden items-center gap-3 px-2 py-2.5 sm:grid", showRound ? GRID_UPCOMING : GRID)}>
                {code}
                {showRound && <span className="truncate text-xs text-muted-foreground">{row.roundLabel}</span>}
                <Team team={home} side="home" lost={homeLost} />
                <Score match={match} />
                <Team team={away} side="away" lost={awayLost} />
                <Status row={row} timeZone={timeZone} today={today} />
                {!showRound && <span className="pointer-events-auto relative z-10 flex items-center justify-end gap-1">{actions}</span>}
            </div>
            <div className="pointer-events-none px-2 py-3 sm:hidden">
                <div className="mb-1.5 flex items-center gap-2">
                    {code}
                    {showRound && <span className="truncate text-xs text-muted-foreground">{row.roundLabel}</span>}
                    <span className="ml-auto"><Status row={row} timeZone={timeZone} today={today} /></span>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-1">
                    <Team team={home} side="home" lost={homeLost} />
                    <span className={cn("font-mono text-sm tabular-nums", homeLost ? "text-muted-foreground" : "font-semibold")}>{completed ? match.homeSets ?? 0 : ""}</span>
                    <Team team={away} side="away" lost={awayLost} />
                    <span className={cn("font-mono text-sm tabular-nums", awayLost ? "text-muted-foreground" : "font-semibold")}>{completed ? match.awaySets ?? 0 : ""}</span>
                </div>
                {!showRound && <div className="pointer-events-auto relative z-10 mt-2 flex items-center gap-1 empty:hidden">{actions}</div>}
            </div>
        </div>
    );
}
