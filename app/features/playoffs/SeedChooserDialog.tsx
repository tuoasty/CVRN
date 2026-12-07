"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/app/components/ui/dialog";
import { Button } from "@/app/components/ui/button";
import { DefaultTeamLogo } from "@/app/components/ui/DefaultTeamLogo";
import { useTeamsBySeason } from "@/app/hooks/useTeams";
import { useStandings } from "@/app/hooks/useStandings";
import { ordinalSuffix } from "@/app/utils/placement";
import { cn } from "@/lib/utils";
import type { Team } from "@/shared/types/db";
import type { PlayoffTemplate } from "@/server/domains/playoff/types";
import { seedEntryRounds, type SeedEntryRound } from "./seedEntryRounds";

type SeedChooserDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    seasonId: string;
    regionId: string;
    template: PlayoffTemplate;
    initialSeedOrder?: string[] | null;
    onConfirm: (seedOrder: string[]) => void;
};

export function SeedChooserDialog({
    open,
    onOpenChange,
    seasonId,
    regionId,
    template,
    initialSeedOrder,
    onConfirm,
}: SeedChooserDialogProps) {
    const { teams, isLoading: teamsLoading, error: teamsError } = useTeamsBySeason(seasonId);
    const { standings, isLoading: standingsLoading, error: standingsError } = useStandings(seasonId, regionId || undefined);

    const standingsOrder = useMemo(() => {
        const teamIds = new Set(teams.map((t) => t.id));
        const ranked = [...standings]
            .filter((s) => s.team_id && teamIds.has(s.team_id))
            .sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999))
            .map((s) => s.team_id as string);
        const rankedSet = new Set(ranked);
        const unranked = teams
            .filter((t) => !rankedSet.has(t.id))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((t) => t.id);
        return [...ranked, ...unranked];
    }, [teams, standings]);

    const rankByTeamId = useMemo(() => {
        const map = new Map<string, number>();
        for (const s of standings) {
            if (s.team_id && s.rank != null) map.set(s.team_id, s.rank);
        }
        return map;
    }, [standings]);

    const rounds = useMemo(() => seedEntryRounds(template), [template]);
    const isLoading = teamsLoading || standingsLoading;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="rounded-sm max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Custom seeding</DialogTitle>
                    <DialogDescription>
                        Starts from the standings. Tap two teams to swap their places, including a team from Not qualified.
                        Each team shows its seed on the left and its standings place on the right.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">Loading teams...</p>
                ) : teamsError || standingsError ? (
                    <p className="py-8 text-center text-sm text-destructive">Could not load teams and standings. Close and reopen to try again.</p>
                ) : (
                    <SeedBracket
                        key={seasonId}
                        teams={teams}
                        rounds={rounds}
                        standingsOrder={standingsOrder}
                        initialSeedOrder={initialSeedOrder ?? null}
                        rankByTeamId={rankByTeamId}
                        totalTeams={template.teams}
                        onConfirm={onConfirm}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}

type SeedBracketProps = {
    teams: Team[];
    rounds: SeedEntryRound[];
    standingsOrder: string[];
    initialSeedOrder: string[] | null;
    rankByTeamId: Map<string, number>;
    totalTeams: number;
    onConfirm: (seedOrder: string[]) => void;
};

function buildInitialOrder(standingsOrder: string[], initialSeedOrder: string[] | null): string[] {
    if (!initialSeedOrder) return standingsOrder;
    const known = new Set(standingsOrder);
    const seeds = initialSeedOrder.filter((id) => known.has(id));
    const seeded = new Set(seeds);
    return [...seeds, ...standingsOrder.filter((id) => !seeded.has(id))];
}

function SeedBracket({ teams, rounds, standingsOrder, initialSeedOrder, rankByTeamId, totalTeams, onConfirm }: SeedBracketProps) {
    const [order, setOrder] = useState<string[]>(() => buildInitialOrder(standingsOrder, initialSeedOrder));
    const [pickedId, setPickedId] = useState<string | null>(null);

    const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
    const changedCount = order.slice(0, totalTeams).filter((id, i) => standingsOrder[i] !== id).length;
    const hasEnoughTeams = order.length >= totalTeams;
    const isStandingsOrder = order.every((id, i) => standingsOrder[i] === id);
    const pickedTeam = pickedId ? teamById.get(pickedId) : undefined;
    const pool = order.slice(totalTeams);

    const handlePick = (teamId: string) => {
        if (pickedId === null) {
            setPickedId(teamId);
            return;
        }
        if (pickedId !== teamId) {
            setOrder((prev) => {
                const a = prev.indexOf(pickedId);
                const b = prev.indexOf(teamId);
                const next = [...prev];
                [next[a], next[b]] = [next[b], next[a]];
                return next;
            });
        }
        setPickedId(null);
    };

    const renderTeam = (teamId: string | undefined, seed: number | null) => {
        const team = teamId ? teamById.get(teamId) : undefined;
        if (!team) {
            return (
                <p className="flex min-h-11 items-center gap-2 px-2 text-sm text-muted-foreground">
                    {seed !== null && <span className="w-6 font-mono tabular-nums">{seed}</span>}
                    No team
                </p>
            );
        }
        const isPicked = pickedId === team.id;
        const rank = rankByTeamId.get(team.id);
        return (
            <button
                type="button"
                onClick={() => handlePick(team.id)}
                aria-pressed={isPicked}
                aria-label={`${seed !== null ? `Seed ${seed}, ` : ""}${team.name}${rank != null ? `, ${ordinalSuffix(rank)} in standings` : ""}`}
                className={cn(
                    "flex min-h-11 w-full min-w-0 items-center gap-2 px-2 text-left text-sm transition-colors hover:bg-muted/30 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
                    isPicked && "bg-muted/30",
                )}
            >
                {seed !== null && <span className="w-6 shrink-0 font-mono tabular-nums text-muted-foreground">{seed}</span>}
                <span className="relative h-6 w-6 shrink-0">
                    {team.logo_url ? (
                        <Image src={team.logo_url} alt="" fill sizes="24px" className="object-contain" />
                    ) : (
                        <DefaultTeamLogo sizes="24px" />
                    )}
                </span>
                <span className={cn("flex-1 truncate", isPicked && "font-semibold underline decoration-2 underline-offset-4")}>
                    {team.name}
                </span>
                {rank != null && (
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">{ordinalSuffix(rank)}</span>
                )}
            </button>
        );
    };

    return (
        <>
            <p className="min-h-5 text-sm" aria-live="polite">
                {pickedTeam ? (
                    <>Swapping <span className="font-semibold">{pickedTeam.name}</span>. Tap another team, or tap it again to cancel.</>
                ) : (
                    <span className="text-muted-foreground">
                        {changedCount === 0 ? "Same as standings." : `${changedCount} ${changedCount === 1 ? "seed differs" : "seeds differ"} from standings.`}
                    </span>
                )}
            </p>

            {!hasEnoughTeams && (
                <p className="text-sm text-destructive">
                    This season has {order.length} teams, but the template needs {totalTeams}.
                </p>
            )}

            <div className="-mx-2 max-h-[60vh] space-y-6 overflow-y-auto px-2">
                {rounds.map((round) => (
                    <section key={round.key} aria-labelledby={`seed-round-${round.key}`}>
                        <h3 id={`seed-round-${round.key}`} className="mb-2 text-sm font-semibold">{round.label}</h3>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {round.matches.map((match) => (
                                <div key={match.code} className="border border-border">
                                    <p className="px-2 pt-1.5 font-mono text-xs text-muted-foreground">{match.code}</p>
                                    {match.slots.map((slot, i) => (
                                        <div key={i} className={cn(i === 1 && "border-t border-border/30")}>
                                            {slot.kind === "seed" ? (
                                                renderTeam(order[slot.seed - 1], slot.seed)
                                            ) : (
                                                <p className="flex min-h-11 items-center px-2 text-sm text-muted-foreground">{slot.label}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </section>
                ))}

                {pool.length > 0 && (
                    <section aria-labelledby="seed-round-pool">
                        <h3 id="seed-round-pool" className="mb-2 text-sm font-semibold">Not qualified</h3>
                        <ul className="grid sm:grid-cols-2">
                            {pool.map((teamId) => (
                                <li key={teamId}>{renderTeam(teamId, null)}</li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>

            <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                        setOrder(standingsOrder);
                        setPickedId(null);
                    }}
                    disabled={isStandingsOrder}
                    className="rounded-sm"
                >
                    Reset to standings
                </Button>
                <Button
                    type="button"
                    disabled={!hasEnoughTeams}
                    onClick={() => onConfirm(order.slice(0, totalTeams))}
                    className="rounded-sm"
                >
                    Use these seeds
                </Button>
            </DialogFooter>
        </>
    );
}
