"use client";

import {type RefObject, useEffect, useMemo, useRef, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowDown, ChevronLeft, ChevronRight} from "lucide-react";
import {cn} from "@/lib/utils";
import {Button} from "@/app/components/ui/button";
import {Skeleton} from "@/app/components/ui/skeleton";
import SearchBox from "@/app/features/information/SearchBox";
import {useBracketContestBoard} from "@/app/hooks/useBracketContest";
import type {BracketContestBoard as Board, BracketContestBoardRow} from "@/server/domains/bracketContest";
import type {TeamWithRegion} from "@/server/domains/team";
import {clampPage, pageCount, pageOfIndex, pageWindow} from "./boardPaging";
import {searchRows} from "./boardSearch";
import {MostPicked, MostPickedSkeleton} from "./MostPicked";
import {ProfileAvatar} from "./ProfileAvatar";

const CELL = "px-2 py-3 sm:px-4";
const HEAD = "pb-2 pt-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground";
const NUM = "text-center font-mono tabular-nums";
const GRID_COLS = "grid-cols-[2.5rem_minmax(0,1fr)_4.5rem_4rem_0.75rem] sm:grid-cols-[3.5rem_minmax(0,1fr)_6rem_8rem_0.75rem]";
const LAYOUT = "grid items-start gap-11 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-12";
const MESSAGE = "py-10 text-center text-sm text-muted-foreground";
const SKELETON_ROWS = 8;
const SEARCH_SIZE = "h-11 w-full sm:w-[260px] md:h-9";

function percent(row: BracketContestBoardRow): string {
    if (row.decided === 0) return "–";
    return `${Math.round((row.correct / row.decided) * 100)}%`;
}

function Columns() {
    return (
        <colgroup>
            <col className="w-10 sm:w-14" />
            <col />
            <col className="w-[4.5rem] sm:w-24" />
            <col className="w-16 sm:w-32" />
            <col className="w-3" />
        </colgroup>
    );
}

function HeaderRow() {
    return (
        <tr className="border-b border-border">
            <th scope="col" className={cn(CELL, HEAD, "text-left")}>#</th>
            <th scope="col" className={cn(CELL, HEAD, "text-left")}>Player</th>
            <th scope="col" className={cn(CELL, HEAD, "text-center")}>Points</th>
            <th scope="col" className={cn(CELL, HEAD, "text-center")} title="Correct picks out of matches decided so far">Correct</th>
            <th aria-hidden className="p-0" />
        </tr>
    );
}

function Player({row, own}: {row: BracketContestBoardRow; own: boolean}) {
    return (
        <>
            <ProfileAvatar avatarUrl={row.avatarUrl} defaultAvatarIndex={row.defaultAvatarIndex} />
            <span className="flex min-w-0 flex-col">
                <span className={cn("truncate font-semibold text-foreground underline-offset-4", own ? "underline decoration-2" : "decoration-muted-foreground group-hover:underline")}>
                    {row.displayName}
                </span>
                {row.username && <span className="truncate text-xs text-muted-foreground">@{row.username}</span>}
            </span>
        </>
    );
}

function Correct({row}: {row: BracketContestBoardRow}) {
    return (
        <>
            {percent(row)}
            <span className="ml-2 hidden text-muted-foreground sm:inline">{row.correct}/{row.decided}</span>
        </>
    );
}

function BoardRow({row, own, href, rowRef}: {
    row: BracketContestBoardRow;
    own: boolean;
    href: string;
    rowRef?: RefObject<HTMLTableRowElement | null>;
}) {
    const router = useRouter();
    return (
        <tr
            ref={rowRef}
            onClick={(event) => {
                if (!(event.target as Element).closest("a")) router.push(href);
            }}
            className="group cursor-pointer scroll-mt-32 transition-colors duration-150 hover:bg-muted/30 motion-reduce:transition-none xl:scroll-mt-20"
        >
            <td className={cn(CELL, "font-mono tabular-nums text-muted-foreground")}>{row.rank}</td>
            <td className={CELL}>
                <Link href={href} className="-my-3 flex min-h-11 min-w-0 items-center gap-2 py-3 sm:gap-3">
                    <Player row={row} own={own} />
                </Link>
            </td>
            <td className={cn(CELL, NUM, "font-semibold")}>{row.points}</td>
            <td className={cn(CELL, NUM, "whitespace-nowrap")}><Correct row={row} /></td>
            <td className="p-0">
                <ChevronRight aria-hidden className="size-3 text-muted-foreground" />
            </td>
        </tr>
    );
}

function Pager({page, pages, rows, onChange}: {page: number; pages: number; rows: number; onChange: (page: number) => void}) {
    if (pages <= 1) return null;
    const {start, end} = pageWindow(page, rows);
    return (
        <nav aria-label="Leaderboard pages" className="mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className="font-mono text-xs tabular-nums text-muted-foreground">{start + 1}-{end} of {rows}</p>
            <div className="flex items-center gap-3">
                <Button variant="outline" className="h-11 w-11 sm:w-auto md:h-9" disabled={page <= 1} onClick={() => onChange(page - 1)}>
                    <ChevronLeft aria-hidden />
                    <span className="sr-only sm:not-sr-only">Prev</span>
                </Button>
                <span aria-live="polite" className="font-mono text-xs tabular-nums text-muted-foreground">Page {page} of {pages}</span>
                <Button variant="outline" className="h-11 w-11 sm:w-auto md:h-9" disabled={page >= pages} onClick={() => onChange(page + 1)}>
                    <span className="sr-only sm:not-sr-only">Next</span>
                    <ChevronRight aria-hidden />
                </Button>
            </div>
        </nav>
    );
}

function OwnRowBar({row, onClick}: {row: BracketContestBoardRow; onClick: () => void}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Show your row, rank ${row.rank}`}
            className={cn(
                "sticky bottom-0 z-10 mt-3 grid w-full items-center border-t border-border bg-background text-left text-sm transition-colors duration-150 hover:bg-muted motion-reduce:transition-none",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
                GRID_COLS,
            )}
        >
            <span className={cn(CELL, "font-mono tabular-nums text-muted-foreground")}>{row.rank}</span>
            <span className={cn(CELL, "flex min-w-0 items-center gap-2 sm:gap-3")}>
                <Player row={row} own />
            </span>
            <span className={cn(CELL, NUM, "font-semibold")}>{row.points}</span>
            <span className={cn(CELL, NUM, "whitespace-nowrap")}><Correct row={row} /></span>
            <ArrowDown aria-hidden className="size-3 text-muted-foreground" />
        </button>
    );
}

type PointsProps = {
    rows: BracketContestBoardRow[];
    page: number;
    onPageChange: (page: number) => void;
    ownEntryId: string | null;
    entryBaseHref: string;
};

function PointsBoard({rows, page: requested, onPageChange, ownEntryId, entryBaseHref}: PointsProps) {
    const page = clampPage(requested, rows.length);
    const pages = pageCount(rows.length);
    const {start, end} = pageWindow(page, rows.length);
    const ownIndex = ownEntryId ? rows.findIndex((row) => row.entryId === ownEntryId) : -1;
    const ownOnPage = ownIndex >= start && ownIndex < end;
    const topRef = useRef<HTMLDivElement>(null);
    const ownRowRef = useRef<HTMLTableRowElement>(null);
    const pendingJump = useRef(false);
    const [ownInView, setOwnInView] = useState(true);

    useEffect(() => {
        const element = ownRowRef.current;
        if (!ownOnPage || !element) return;
        const observer = new IntersectionObserver(([entry]) => setOwnInView(entry.isIntersecting));
        observer.observe(element);
        return () => observer.disconnect();
    }, [ownOnPage, page]);

    useEffect(() => {
        if (!pendingJump.current || !ownOnPage) return;
        pendingJump.current = false;
        showOwnRow(ownRowRef.current);
    }, [ownOnPage, page]);

    const changePage = (next: number) => {
        onPageChange(next);
        const top = topRef.current;
        if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({block: "start"});
    };

    const jumpToOwnRow = () => {
        if (ownOnPage) {
            showOwnRow(ownRowRef.current);
            return;
        }
        pendingJump.current = true;
        onPageChange(pageOfIndex(ownIndex));
    };

    return (
        <div ref={topRef} className="min-w-0 scroll-mt-32 xl:scroll-mt-20">
            <table className="w-full table-fixed border-collapse text-sm">
                <Columns />
                <thead><HeaderRow /></thead>
                <tbody>
                    {rows.slice(start, end).map((row) => {
                        const own = row.entryId === ownEntryId;
                        return (
                            <BoardRow
                                key={row.entryId}
                                row={row}
                                own={own}
                                href={`${entryBaseHref}/${row.entryId}`}
                                rowRef={own ? ownRowRef : undefined}
                            />
                        );
                    })}
                </tbody>
            </table>
            <Pager page={page} pages={pages} rows={rows.length} onChange={changePage} />
            {ownIndex >= 0 && !(ownOnPage && ownInView) && <OwnRowBar row={rows[ownIndex]} onClick={jumpToOwnRow} />}
        </div>
    );
}

function showOwnRow(row: HTMLTableRowElement | null) {
    if (!row) return;
    row.scrollIntoView({block: "center"});
    row.querySelector("a")?.focus({preventScroll: true});
}

export function BoardSkeleton() {
    return (
        <div aria-busy="true" className="min-w-0">
            <table className="w-full table-fixed border-collapse text-sm">
                <Columns />
                <thead><HeaderRow /></thead>
                <tbody>
                    {Array.from({length: SKELETON_ROWS}, (_, i) => (
                        <tr key={i}>
                            <td className={CELL}><Skeleton className="h-4 w-4" /></td>
                            <td className={CELL}>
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
                            <td className="p-0" />
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function LeaderboardSkeleton() {
    return (
        <div className={LAYOUT}>
            <div className="min-w-0 space-y-4">
                <Skeleton className={SEARCH_SIZE} />
                <BoardSkeleton />
            </div>
            <MostPickedSkeleton />
        </div>
    );
}

type BoardProps = {
    seasonId: string;
    page: number;
    onPageChange: (page: number) => void;
    teams: TeamWithRegion[];
    ownEntryId: string | null;
    entryBaseHref: string;
    admin?: boolean;
};

export function BracketContestBoard({seasonId, page, onPageChange, teams, ownEntryId, entryBaseHref, admin = false}: BoardProps) {
    const {board, isLoading, notClosed, error, retry} = useBracketContestBoard(seasonId, true, admin);
    const teamsById = useMemo(() => new Map(teams.map((team) => [team.id, team])), [teams]);
    const [query, setQuery] = useState("");

    if (notClosed) {
        return <p className={MESSAGE}>The leaderboard shows once the contest closes.</p>;
    }

    if (error) {
        return (
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="text-sm text-muted-foreground">The leaderboard could not be loaded.</p>
                <Button variant="outline" onClick={retry}>Retry</Button>
            </div>
        );
    }

    if (isLoading || !board) return <LeaderboardSkeleton />;

    if (board.rows.length === 0) {
        return <p className={MESSAGE}>No published brackets.</p>;
    }

    const matched = searchRows(board.rows, query);
    const search = (next: string) => {
        setQuery(next);
        onPageChange(1);
    };

    return (
        <div className={LAYOUT}>
            <div className="min-w-0 space-y-4">
                <SearchBox value={query} onChange={search} placeholder="Search by Discord name" className={SEARCH_SIZE} />
                <p role="status" className="sr-only">{query.trim() && `${matched.length} ${matched.length === 1 ? "player" : "players"} found`}</p>
                {matched.length === 0 ? (
                    <p className={MESSAGE}>No player matches that name.</p>
                ) : (
                    <PointsBoard
                        rows={matched}
                        page={page}
                        onPageChange={onPageChange}
                        ownEntryId={ownEntryId}
                        entryBaseHref={entryBaseHref}
                    />
                )}
            </div>
            <MostPicked stats={board.stats} entries={board.rows.length} teamsById={teamsById} />
        </div>
    );
}

export function BoardSummary({board}: {board: Board | null}) {
    if (!board || board.rows.length === 0) return null;
    const entries = board.rows.length;
    const started = board.rows.some((row) => row.decided > 0);

    return (
        <>
            {" · "}
            <span className="font-mono tabular-nums text-foreground">{entries}</span>
            {entries === 1 ? " entry" : " entries"}
            {" · max "}
            <span className="font-mono tabular-nums text-foreground">{board.max}</span>
            {" points"}
            {!started && " · No playoff results yet."}
        </>
    );
}
