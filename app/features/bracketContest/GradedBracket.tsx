"use client";

import {useCallback, useMemo} from "react";
import Link from "next/link";
import {ChevronLeft} from "lucide-react";
import type {Match, PlayoffBracket} from "@/shared/types/db";
import type {TeamWithRegion} from "@/server/domains/team";
import type {BracketContestEntry} from "@/server/domains/bracketContest";
import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {Button} from "@/app/components/ui/button";
import {Skeleton} from "@/app/components/ui/skeleton";
import {BracketCanvas} from "@/app/features/playoffs/BracketCanvas";
import {useBracketContestEntry} from "@/app/hooks/useBracketContest";
import {toast} from "@/app/utils/toast";
import {clientLogger} from "@/app/utils/clientLogger";
import {buildPickGraph, entrySeeds, prunePicks, resolveSlots} from "@/shared/bracketContest/pickGraph";
import {buildActualState, buildScoringModel, scoreEntry} from "@/shared/bracketContest/scoring";
import {GRADED_FOOTER_HEIGHT, GradedMatchCard} from "./GradedMatchCard";
import {LeaderboardButton} from "./LeaderboardButton";
import {PickMatchCardSkeleton, sourceLabel, type PickRow} from "./PickMatchCard";
import {PickRounds} from "./PickRounds";
import {ProfileAvatar} from "./ProfileAvatar";

type Props = {
    entryId: string;
    brackets: PlayoffBracket[];
    matches: Match[];
    teams: TeamWithRegion[];
};

const NOT_SETTLED = () => false;

function OwnActions({shareHref}: {shareHref?: string}) {
    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(`${window.location.origin}${shareHref}`);
            toast.success("Link copied");
        } catch (error) {
            clientLogger.error("GradedBracket", "Copy bracket link failed", {shareHref, error});
            toast.error("Could not copy the link");
        }
    };

    return (
        <div className="flex justify-end gap-3">
            {shareHref && (
                <Button variant="outline" className="h-11 md:h-9" onClick={() => void copyLink()}>
                    Share link
                </Button>
            )}
            <LeaderboardButton />
        </div>
    );
}

export function OwnGradedSkeleton({brackets, matches}: {brackets: PlayoffBracket[]; matches: Match[]}) {
    return <GradedSkeleton back={<OwnActions />} brackets={brackets} matches={matches} />;
}

export function GradedBracket({entryId, brackets, matches, teams, own = false, adminHref}: Props & {own?: boolean; adminHref?: string}) {
    const {season, region} = useSeasonContext();
    const {entry, isLoading, notClosed, notPublic, error, retry} = useBracketContestEntry(season.id, entryId, !!adminHref);
    const contestHref = `/${region.code.toLowerCase()}/${season.slug}/bracket`;

    const back = own ? <OwnActions shareHref={`${contestHref}/${entryId}`} /> : (
        <Link
            href={adminHref ?? (notClosed ? contestHref : `${contestHref}/leaderboard`)}
            className="inline-flex min-h-11 items-center gap-1 text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline md:min-h-6"
        >
            <ChevronLeft aria-hidden className="size-3" />
            {notClosed ? "Bracket contest" : "Leaderboard"}
        </Link>
    );

    if (notClosed || notPublic) {
        return (
            <div className="page-wide space-y-4 py-6">
                {back}
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket</h1>
                <p className="py-10 text-center text-sm text-muted-foreground">
                    {notClosed ? "Brackets show once the contest opens." : "This bracket is not public."}
                </p>
            </div>
        );
    }

    if (error && !entry) {
        return (
            <div className="page-wide space-y-4 py-6">
                {back}
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket</h1>
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <p className="text-sm text-muted-foreground">This bracket could not be loaded.</p>
                    <Button variant="outline" onClick={retry}>Retry</Button>
                </div>
            </div>
        );
    }

    if (isLoading || !entry) return <GradedSkeleton back={back} brackets={brackets} matches={matches} />;

    return <GradedTree back={back} own={own} entry={entry} brackets={brackets} matches={matches} teams={teams} />;
}

function Stat({label, value, detail}: {label: string; value: string; detail: string}) {
    return (
        <div>
            <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
            <dd className="mt-1 font-mono text-2xl font-semibold tabular-nums text-foreground">{value}</dd>
            <dd className="mt-0.5 text-xs text-muted-foreground">{detail}</dd>
        </div>
    );
}

type TreeProps = Omit<Props, "entryId"> & {back: React.ReactNode; own: boolean; entry: BracketContestEntry};

function GradedTree({back, own, entry, brackets, matches, teams}: TreeProps) {
    const {row, entries} = entry;
    const graph = useMemo(() => buildPickGraph(brackets, matches), [brackets, matches]);
    const seeds = useMemo(() => entrySeeds(graph), [graph]);
    const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
    const picks = useMemo(() => prunePicks(graph, entry.picks).picks, [graph, entry.picks]);
    const slots = useMemo(() => resolveSlots(graph, picks), [graph, picks]);
    const {actual, score} = useMemo(() => {
        const model = buildScoringModel(graph);
        const state = buildActualState(model, graph, matches);
        return {actual: state, score: scoreEntry(model, graph, state, picks)};
    }, [graph, matches, picks]);

    const isSettled = useCallback((bracket: PlayoffBracket) => !!actual.outcomes.get(bracket.id)?.winner, [actual]);
    const teamName = (teamId: string | null) => (teamId ? teamsById.get(teamId)?.name : undefined) ?? "Another team";

    const renderMatch = (bracket: PlayoffBracket) => {
        const node = graph.nodes.get(bracket.id);
        const grade = score.grades.get(bracket.id);
        if (!node || !grade) return null;
        const resolved = slots.get(bracket.id) ?? {home: null, away: null};
        const pick = picks[bracket.id];

        const rowFor = (side: "home" | "away"): PickRow => {
            const teamId = resolved[side];
            return {
                teamId,
                team: teamId ? teamsById.get(teamId) : undefined,
                seed: teamId ? seeds.get(teamId) ?? null : null,
                source: sourceLabel(graph, node[side]),
                state: !teamId ? "pending" : !pick ? "open" : pick === teamId ? "picked" : "out",
                clickable: false,
            };
        };

        return (
            <GradedMatchCard
                matchCode={node.matchCode}
                rows={[rowFor("home"), rowFor("away")]}
                grade={grade}
                teamName={teamName}
                own={own}
            />
        );
    };

    const decided = score.correct + score.incorrect;
    const percent = decided === 0 ? "–" : `${Math.round((score.correct / decided) * 100)}%`;

    return (
        <>
            <div className="page-wide space-y-4 py-6">
                {back}
                <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-6">
                    <div className="flex min-w-0 items-center gap-4">
                        <ProfileAvatar avatarUrl={row.avatarUrl} defaultAvatarIndex={row.defaultAvatarIndex} size={56} />
                        <div className="min-w-0">
                            <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">{row.displayName}</h1>
                            {row.username && <p className="truncate text-[13px] text-muted-foreground">@{row.username}</p>}
                        </div>
                    </div>
                    <dl className="grid w-full grid-cols-3 gap-4 sm:w-auto sm:gap-x-12">
                        <Stat label="Points" value={String(row.points)} detail={`Rank ${row.rank} of ${entries}`} />
                        <Stat label="Correct" value={percent} detail={`${score.correct} of ${decided} decided`} />
                        <Stat label="Still possible" value={String(score.correct + score.pending)} detail={`of ${score.total} matches`} />
                    </dl>
                </div>
            </div>
            <div className="page-bleed hidden pb-6 md:block">
                <BracketCanvas brackets={brackets} renderMatch={renderMatch} isSettled={isSettled} footerHeight={GRADED_FOOTER_HEIGHT} />
            </div>
            <div className="page-wide pb-6 md:hidden">
                <PickRounds brackets={brackets} renderMatch={renderMatch} isSettled={isSettled} showProgress={false} />
            </div>
        </>
    );
}

function GradedSkeleton({back, brackets, matches}: {back: React.ReactNode; brackets: PlayoffBracket[]; matches: Match[]}) {
    const graph = useMemo(() => buildPickGraph(brackets, matches), [brackets, matches]);
    const renderSkeleton = (bracket: PlayoffBracket) => (
        <PickMatchCardSkeleton matchCode={graph.nodes.get(bracket.id)?.matchCode ?? ""} footer />
    );
    return (
        <div aria-busy="true">
            <div className="page-wide space-y-4 py-6">
                {back}
                <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-6">
                    <div className="flex items-center gap-4">
                        <Skeleton className="size-14" />
                        <div className="space-y-2">
                            <Skeleton className="h-6 w-40" />
                            <Skeleton className="h-4 w-24" />
                        </div>
                    </div>
                    <div className="grid w-full grid-cols-3 gap-4 sm:w-auto sm:gap-x-12">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="space-y-2">
                                <Skeleton className="h-4 w-16" />
                                <Skeleton className="h-7 w-14" />
                                <Skeleton className="h-4 w-24" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="page-bleed hidden pb-6 md:block">
                <BracketCanvas brackets={brackets} renderMatch={renderSkeleton} isSettled={NOT_SETTLED} footerHeight={GRADED_FOOTER_HEIGHT} />
            </div>
            <div className="page-wide pb-6 md:hidden">
                <PickRounds brackets={brackets} renderMatch={renderSkeleton} isSettled={NOT_SETTLED} showProgress={false} />
            </div>
        </div>
    );
}
