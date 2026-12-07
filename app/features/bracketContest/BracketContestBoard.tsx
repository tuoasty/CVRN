"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {ChevronRight} from "lucide-react";
import {cn} from "@/lib/utils";
import {Button} from "@/app/components/ui/button";
import {Skeleton} from "@/app/components/ui/skeleton";
import {useBracketContestBoard} from "@/app/hooks/useBracketContest";
import type {BracketContestBoardRow} from "@/server/domains/bracketContest";
import type {TeamWithRegion} from "@/server/domains/team";
import {PredictionsByPlacement, PredictionsByPlacementSkeleton} from "./PredictionsByPlacement";
import {PredictionsByTeam, PredictionsByTeamSkeleton} from "./PredictionsByTeam";
import {ProfileAvatar} from "./ProfileAvatar";

const CELL = "px-2 py-3 sm:px-4";
const HEAD = "pb-2 pt-0 text-xs font-semibold text-muted-foreground";
const NUM = "text-center font-mono tabular-nums";
const SKELETON_ROWS = 6;

function percent(row: BracketContestBoardRow): string {
    if (row.decided === 0) return "–";
    return `${Math.round((row.correct / row.decided) * 100)}%`;
}

function HeaderRow() {
    return (
        <tr className="border-b border-border">
            <th scope="col" className={cn(CELL, HEAD, "w-12 text-left")}>#</th>
            <th scope="col" className={cn(CELL, HEAD, "text-left")}>Player</th>
            <th scope="col" className={cn(CELL, HEAD, "text-center")}>Points</th>
            <th scope="col" className={cn(CELL, HEAD, "text-center")} title="Correct picks out of matches decided so far">Correct</th>
            <th aria-hidden className="w-3 p-0" />
        </tr>
    );
}

function BoardRow({row, own, href}: {row: BracketContestBoardRow; own: boolean; href: string}) {
    const router = useRouter();
    return (
        <tr
            onClick={(event) => {
                if (!(event.target as Element).closest("a")) router.push(href);
            }}
            className="group cursor-pointer transition-colors duration-150 hover:bg-muted/30 motion-reduce:transition-none">
            <td className={cn(CELL, "font-mono tabular-nums text-muted-foreground")}>{row.rank}</td>
            <td className={cn(CELL, "w-full max-w-0")}>
                <Link href={href} className="-my-3 flex min-h-11 min-w-0 items-center gap-2 py-3 sm:gap-3">
                    <ProfileAvatar avatarUrl={row.avatarUrl} defaultAvatarIndex={row.defaultAvatarIndex} />
                    <span className="flex min-w-0 flex-col">
                        <span className={cn("truncate font-semibold text-foreground underline-offset-4", own ? "underline decoration-2" : "decoration-muted-foreground group-hover:underline")}>
                            {row.displayName}
                        </span>
                        {row.username && <span className="truncate text-xs text-muted-foreground">@{row.username}</span>}
                    </span>
                </Link>
            </td>
            <td className={cn(CELL, NUM, "font-semibold")}>{row.points}</td>
            <td className={cn(CELL, NUM, "whitespace-nowrap")}>
                {percent(row)}
                <span className="ml-2 hidden text-muted-foreground sm:inline">{row.correct}/{row.decided}</span>
            </td>
            <td className="p-0">
                <ChevronRight aria-hidden className="size-3 text-muted-foreground" />
            </td>
        </tr>
    );
}

export function BoardSkeleton() {
    return (
        <div aria-busy="true">
            <table className="w-full border-collapse text-sm">
                <thead><HeaderRow /></thead>
                <tbody>
                    {Array.from({length: SKELETON_ROWS}, (_, i) => (
                        <tr key={i}>
                            <td className={CELL}><Skeleton className="h-4 w-4" /></td>
                            <td className={cn(CELL, "w-full max-w-0")}>
                                <span className="flex items-center gap-2 sm:gap-3">
                                    <Skeleton className="size-7 shrink-0" />
                                    <span className="flex flex-col gap-1">
                                        <Skeleton className="h-4 w-32" />
                                        <Skeleton className="h-3 w-20" />
                                    </span>
                                </span>
                            </td>
                            <td className={CELL}><Skeleton className="mx-auto h-4 w-10" /></td>
                            <td className={CELL}><Skeleton className="mx-auto h-4 w-10" /></td>
                            <td className="w-3 p-0" />
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export type BoardView = "points" | "placement" | "team";

const SKELETONS = {
    points: BoardSkeleton,
    placement: PredictionsByPlacementSkeleton,
    team: PredictionsByTeamSkeleton,
};

type BoardProps = {
    seasonId: string;
    view: BoardView;
    teams: TeamWithRegion[];
    ownEntryId: string | null;
    entryBaseHref: string;
};

export function BracketContestBoard({seasonId, view, teams, ownEntryId, entryBaseHref}: BoardProps) {
    const {board, isLoading, notClosed, error, retry} = useBracketContestBoard(seasonId, true);

    if (notClosed) {
        return <p className="py-10 text-center text-sm text-muted-foreground">The leaderboard shows once the contest closes.</p>;
    }

    if (error) {
        return (
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="text-sm text-muted-foreground">The leaderboard could not be loaded.</p>
                <Button variant="outline" onClick={retry}>Retry</Button>
            </div>
        );
    }

    if (isLoading || !board) {
        const ViewSkeleton = SKELETONS[view];
        return <ViewSkeleton />;
    }

    if (board.rows.length === 0) {
        return <p className="py-10 text-center text-sm text-muted-foreground">No published brackets.</p>;
    }

    if (view !== "points") {
        const Predictions = view === "placement" ? PredictionsByPlacement : PredictionsByTeam;
        return <Predictions stats={board.stats} entries={board.rows.length} teamsById={new Map(teams.map((t) => [t.id, t]))} />;
    }

    return (
        <table className="w-full border-collapse text-sm">
            <thead><HeaderRow /></thead>
            <tbody>
                {board.rows.map((row) => (
                    <BoardRow key={row.entryId} row={row} own={row.entryId === ownEntryId} href={`${entryBaseHref}/${row.entryId}`} />
                ))}
            </tbody>
        </table>
    );
}

export function BoardSummary({seasonId}: {seasonId: string}) {
    const {board} = useBracketContestBoard(seasonId, true);
    if (!board || board.rows.length === 0) return null;
    const entries = board.rows.length;
    const started = board.rows.some((row) => row.decided > 0);

    return (
        <p className="text-sm text-muted-foreground">
            <span className="font-mono tabular-nums text-foreground">{entries}</span>
            {entries === 1 ? " entry" : " entries"}
            {" · Max "}
            <span className="font-mono tabular-nums text-foreground">{board.max}</span>
            {" points"}
            {!started && " · No playoff results yet."}
        </p>
    );
}
