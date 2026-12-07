"use client";

import Image from "next/image";
import type {TeamWithRegion} from "@/server/domains/team";
import {cn} from "@/lib/utils";
import {DefaultTeamLogo} from "@/app/components/ui/DefaultTeamLogo";
import {getLogoClassName} from "@/app/lib/logoClass";
import {Skeleton} from "@/app/components/ui/skeleton";
import type {PickGraph, SlotSource} from "@/shared/bracketContest/pickGraph";

export function sourceLabel(graph: PickGraph, source: SlotSource): string {
    if (source.kind === "entry") return "TBD";
    const code = graph.nodes.get(source.from)?.matchCode ?? "";
    return `${source.result === "winner" ? "Winner" : "Loser"} of ${code}`;
}

export type PickRowState = "pending" | "open" | "picked" | "out";

export type PickRow = {
    teamId: string | null;
    team?: TeamWithRegion;
    seed: number | null;
    source: string;
    state: PickRowState;
    clickable: boolean;
};

type Props = {
    matchCode: string;
    rows: [PickRow, PickRow];
    note?: string;
    onPick: (teamId: string) => void;
};

export function RowBody({row}: {row: PickRow}) {
    const out = row.state === "out";
    return (
        <>
            <span className="text-right font-mono text-xs tabular-nums text-muted-foreground">{row.seed ?? ""}</span>
            {row.team ? (
                <>
                    <div className={cn("relative h-7 w-7", out && "opacity-50")}>
                        {row.team.logo_url ? (
                            <Image src={row.team.logo_url} alt="" fill sizes="28px" className={getLogoClassName(row.team.logo_bg_removed)} />
                        ) : !row.team.is_bye ? (
                            <DefaultTeamLogo sizes="28px" alt="" />
                        ) : null}
                    </div>
                    <span
                        className={cn(
                            "min-w-0 truncate text-left text-sm",
                            row.state === "picked" && "font-semibold text-foreground underline decoration-2 underline-offset-4",
                            row.state === "open" && "font-medium text-foreground",
                            out && "font-medium text-muted-foreground",
                        )}
                    >
                        {row.team.name}
                    </span>
                </>
            ) : (
                <span className="col-span-2 min-w-0 truncate text-left text-sm font-medium text-muted-foreground">{row.source}</span>
            )}
        </>
    );
}

export const rowClass = "grid h-[46px] w-full grid-cols-[1rem_28px_minmax(0,1fr)] items-center gap-2.5 px-3";

export function PickMatchCard({matchCode, rows, note, onPick}: Props) {
    return (
        <div>
            <div className="mb-1.5 flex h-4 items-center text-xs leading-4">
                <span className="font-mono font-semibold text-foreground">{matchCode}</span>
            </div>
            <div className="border border-border">
                {rows.map((row, i) => {
                    const divider = i === 1 && "border-t border-border/60";
                    if (row.clickable && row.teamId) {
                        const teamId = row.teamId;
                        return (
                            <button
                                key={i}
                                type="button"
                                onClick={() => onPick(teamId)}
                                aria-pressed={row.state === "picked"}
                                className={cn(
                                    rowClass,
                                    divider,
                                    "cursor-pointer transition-colors duration-150 hover:bg-muted/30 focus-visible:relative focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
                                )}
                            >
                                <RowBody row={row} />
                            </button>
                        );
                    }
                    return (
                        <div key={i} className={cn(rowClass, divider)}>
                            <RowBody row={row} />
                        </div>
                    );
                })}
            </div>
            {note && <div className="mt-1.5 text-center text-xs text-muted-foreground">{note}</div>}
        </div>
    );
}

export function PickMatchCardSkeleton({matchCode, footer = false}: {matchCode: string; footer?: boolean}) {
    return (
        <div>
            <div className="mb-1.5 flex h-4 items-center text-xs leading-4">
                <span className="font-mono font-semibold text-foreground">{matchCode}</span>
            </div>
            <div className="border border-border">
                {[0, 1].map((i) => (
                    <div key={i} className={cn(rowClass, i === 1 && "border-t border-border/60")}>
                        <span />
                        <Skeleton className="h-7 w-7" />
                        <Skeleton className={cn("h-3.5", i === 0 ? "w-32" : "w-24")} />
                    </div>
                ))}
            </div>
            {footer && <Skeleton className="mt-1 h-4 w-20" />}
        </div>
    );
}
