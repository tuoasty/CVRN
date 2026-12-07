"use client";

import {useId, useState} from "react";
import Image from "next/image";
import {cn} from "@/lib/utils";
import {DefaultTeamLogo} from "@/app/components/ui/DefaultTeamLogo";
import {Skeleton} from "@/app/components/ui/skeleton";
import {getLogoClassName} from "@/app/lib/logoClass";
import type {TeamWithRegion} from "@/server/domains/team";
import type {PlacementGroup, PredictionStats} from "@/shared/bracketContest/predictionStats";

const SHOWN = 4;
const ROW = "relative grid h-9 grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2.5 px-2";
const HEADING = "border-b border-border px-2 pb-2 text-sm font-semibold text-foreground";
const LABEL = "px-2 pb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground";

export function formatShare(count: number, entries: number): string {
    const percent = Math.round((count * 100) / entries);
    return percent === 0 && count > 0 ? "<1%" : `${percent}%`;
}

function TeamLogo({team}: {team: TeamWithRegion | undefined}) {
    return (
        <span className="relative block size-5 shrink-0">
            {team?.logo_url ? (
                <Image src={team.logo_url} alt="" fill sizes="20px" className={getLogoClassName(team.logo_bg_removed)} />
            ) : (
                <DefaultTeamLogo sizes="20px" />
            )}
        </span>
    );
}

type Pick = {teamId: string; count: number};

function PlacementGroupList({group, picks, entries, teamsById}: {
    group: PlacementGroup;
    picks: Pick[];
    entries: number;
    teamsById: Map<string, TeamWithRegion>;
}) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const headingId = useId();
    const top = Math.max(0, ...picks.map((pick) => pick.count));
    const hidden = picks.length - SHOWN;
    const shown = open ? picks : picks.slice(0, SHOWN);

    return (
        <section aria-labelledby={headingId}>
            <h3 id={headingId} className={HEADING}>{group.label}</h3>
            {picks.length === 0 ? (
                <p className="px-2 pt-2 text-sm text-muted-foreground">No picks.</p>
            ) : (
                <ol id={listId} className="mt-1">
                    {shown.map(({teamId, count}) => {
                        const team = teamsById.get(teamId);
                        const lead = count === top;
                        return (
                            <li key={teamId} className={ROW}>
                                <span
                                    aria-hidden
                                    className="absolute inset-y-1 left-0 min-w-px bg-muted"
                                    style={{width: `${(count * 100) / entries}%`}}
                                />
                                <TeamLogo team={team} />
                                <span
                                    className={cn("relative truncate text-sm", lead ? "font-semibold text-foreground" : "text-muted-foreground")}
                                    title={team?.name}
                                >
                                    {team?.name ?? "Unknown team"}
                                </span>
                                <span className={cn("relative font-mono text-[13px] tabular-nums", lead ? "font-semibold text-foreground" : "text-muted-foreground")}>
                                    {formatShare(count, entries)}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            )}
            {hidden > 0 && (
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={listId}
                    onClick={() => setOpen((value) => !value)}
                    className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-muted-foreground underline-offset-4 transition-colors duration-150 hover:text-foreground hover:underline motion-reduce:transition-none md:min-h-8"
                >
                    {open ? "Show less" : `+${hidden} more`}
                </button>
            )}
        </section>
    );
}

type Props = {stats: PredictionStats; entries: number; teamsById: Map<string, TeamWithRegion>};

export function MostPicked({stats, entries, teamsById}: Props) {
    const picksByGroup = new Map(stats.byPlacement.map((row) => [row.groupKey, row.teams]));
    return (
        <section aria-labelledby="most-picked-heading">
            <h2 id="most-picked-heading" className={LABEL}>Most picked</h2>
            <div className="space-y-8">
                {stats.groups.map((group) => (
                    <PlacementGroupList
                        key={group.key}
                        group={group}
                        picks={picksByGroup.get(group.key) ?? []}
                        entries={entries}
                        teamsById={teamsById}
                    />
                ))}
            </div>
        </section>
    );
}

export function MostPickedSkeleton() {
    return (
        <div aria-busy="true">
            <p className={LABEL}>Most picked</p>
            <div className="space-y-8">
                {Array.from({length: 3}, (_, group) => (
                    <div key={group}>
                        <div className={HEADING}><Skeleton className="h-5 w-10" /></div>
                        <div className="mt-1">
                            {Array.from({length: SHOWN}, (_, row) => (
                                <div key={row} className={ROW}>
                                    <Skeleton className="size-5" />
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="h-4 w-8" />
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
