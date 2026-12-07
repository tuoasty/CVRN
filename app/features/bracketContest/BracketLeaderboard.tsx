"use client";

import type {ReactNode} from "react";
import {useSearchParams} from "next/navigation";
import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {useAccount} from "@/app/components/account/AccountMenu";
import {useBracketContestBoard, useMyBracketContest} from "@/app/hooks/useBracketContest";
import type {TeamWithRegion} from "@/server/domains/team";
import {BoardSummary, BracketContestBoard} from "./BracketContestBoard";
import {parsePageParam} from "./boardPaging";
import {MyBracketButton} from "./MyBracketButton";

export function showPage(page: number) {
    const params = new URLSearchParams(window.location.search);
    if (page <= 1) params.delete("page");
    else params.set("page", String(page));
    const query = params.toString();
    window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
}

export function LeaderboardHeader({children}: {children: ReactNode}) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket leaderboard</h1>
                {children}
            </div>
            <MyBracketButton />
        </div>
    );
}

export function BracketLeaderboard({teams}: {teams: TeamWithRegion[]}) {
    const {season, region} = useSeasonContext();
    const account = useAccount();
    const {entry} = useMyBracketContest(season.id, !!account);
    const {board} = useBracketContestBoard(season.id, true);
    const page = parsePageParam(useSearchParams().get("page"));

    return (
        <div className="page-wide space-y-7 py-6">
            <LeaderboardHeader>
                <p className="mt-1 text-[13px] text-muted-foreground">
                    {season.name} · {region.name}
                    <BoardSummary board={board} />
                </p>
            </LeaderboardHeader>
            <BracketContestBoard
                seasonId={season.id}
                page={page}
                onPageChange={showPage}
                teams={teams}
                ownEntryId={entry?.status === "published" ? entry.id : null}
                entryBaseHref={`/${region.code.toLowerCase()}/${season.slug}/bracket`}
            />
        </div>
    );
}
