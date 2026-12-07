"use client";

import {type ReactNode, useMemo} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {ChevronLeft} from "lucide-react";
import {SeasonProvider} from "@/app/(public)/[region]/[season]/context";
import {useAllMatches} from "@/app/hooks/useMatches";
import {usePlayoffBrackets} from "@/app/hooks/usePlayoffs";
import {useRegions} from "@/app/hooks/useRegions";
import {useSeasons} from "@/app/hooks/useSeasons";
import {useTeams} from "@/app/hooks/useTeams";
import {useBracketContestBoard} from "@/app/hooks/useBracketContest";
import {useAdminContextStore} from "@/app/stores/adminContextStore";
import {BoardSummary, BracketContestBoard, LeaderboardSkeleton} from "./BracketContestBoard";
import {showPage} from "./BracketLeaderboard";
import {parsePageParam} from "./boardPaging";
import {GradedBracket} from "./GradedBracket";

const BASE_HREF = "/admin/playoffs/leaderboard";

function useSelectedSeason() {
    const selectedSeasonId = useAdminContextStore((s) => s.selectedSeasonId);
    const {seasons} = useSeasons();
    const {regions} = useRegions();
    const season = seasons.find((s) => s.id === selectedSeasonId);
    const region = regions.find((r) => r.id === season?.region_id);
    return season && region ? {season, region} : null;
}

function Header({children}: {children?: ReactNode}) {
    return (
        <>
            <Link
                href="/admin/playoffs"
                className="inline-flex min-h-11 items-center gap-1 text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline md:min-h-6"
            >
                <ChevronLeft aria-hidden className="size-3" />
                Playoffs
            </Link>
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket leaderboard</h1>
                {children}
            </div>
        </>
    );
}

export function AdminBracketLeaderboard() {
    const selected = useSelectedSeason();
    const {teams} = useTeams();
    const {board} = useBracketContestBoard(selected?.season.id ?? "", !!selected, true);
    const page = parsePageParam(useSearchParams().get("page"));

    if (!selected) {
        return (
            <div className="page-wide space-y-7 py-6">
                <Header />
                <LeaderboardSkeleton />
            </div>
        );
    }

    const {season, region} = selected;
    return (
        <SeasonProvider season={season} region={region}>
            <div className="page-wide space-y-7 py-6">
                <Header>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                        {season.name} · {region.name}
                        <BoardSummary board={board} />
                    </p>
                </Header>
                <BracketContestBoard
                    key={season.id}
                    seasonId={season.id}
                    page={page}
                    onPageChange={showPage}
                    teams={teams}
                    ownEntryId={null}
                    entryBaseHref={BASE_HREF}
                    admin
                />
            </div>
        </SeasonProvider>
    );
}

export function AdminGradedBracket({entryId}: {entryId: string}) {
    const selected = useSelectedSeason();
    const {brackets} = usePlayoffBrackets(selected?.season.id ?? null);
    const {matches} = useAllMatches();
    const {teams} = useTeams();
    const seasonId = selected?.season.id;
    const playoffMatches = useMemo(
        () => matches.filter((m) => m.season_id === seasonId && m.match_type === "playoffs"),
        [matches, seasonId],
    );

    if (!selected) return null;

    return (
        <SeasonProvider season={selected.season} region={selected.region}>
            <GradedBracket
                entryId={entryId}
                brackets={brackets}
                matches={playoffMatches}
                teams={teams}
                adminHref={BASE_HREF}
            />
        </SeasonProvider>
    );
}
