"use client";

import React, { useMemo, useState } from "react";
import { usePlayoffBrackets, usePlayoffConfigs, generateBracket, resetBrackets, readvancePlayoffMatch } from "@/app/hooks/usePlayoffs";
import { useAllMatches } from "@/app/hooks/useMatches";
import { useTeams } from "@/app/hooks/useTeams";
import { useSeasons } from "@/app/hooks/useSeasons";
import { useRegions } from "@/app/hooks/useRegions";
import { mutate } from "swr";
import { templates } from "@/server/domains/playoff/helpers/playoffTemplates";
import { SeedChooserDialog } from "./SeedChooserDialog";
import { Button } from "@/app/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/app/components/ui/alert-dialog";
import { toast } from "@/app/utils/toast";
import { errorCodeToUserMessage } from "@/app/lib/errorMessages";
import { clientLogger } from "@/app/utils/clientLogger";
import { PlayoffBracketDisplay } from "./PlayoffBracketDisplay";
import { BracketContestControl } from "./BracketContestControl";
import { PlayoffConfigPicker } from "./PlayoffConfigPicker";
import { StandingsHiddenToggle } from "@/app/features/standings/StandingsHiddenToggle";
import { AlertTriangle, Loader2, Trash2, Trophy, ListOrdered, X } from "lucide-react";
import { AdminPageHeader } from "@/app/components/admin/AdminPageHeader";
import { useAdminContextStore } from "@/app/stores/adminContextStore";
import { useIsSuperAdmin } from "@/app/admin/AdminRoleProvider";
import { useBracketContestCounts } from "@/app/hooks/useBracketContest";

export default function PlayoffManagementPage() {
    const { selectedSeasonId, selectedRegionId } = useAdminContextStore();
    const isSuperAdmin = useIsSuperAdmin();
    const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSeedDialogOpen, setIsSeedDialogOpen] = useState(false);
    const [customSeedOrder, setCustomSeedOrder] = useState<string[] | null>(null);
    const [readvanceMatchId, setReadvanceMatchId] = useState<string | null>(null);

    const { seasons: allSeasons } = useSeasons();
    const { regions } = useRegions();
    const selectedRegionCode = regions.find((r) => r.id === selectedRegionId)?.code;
    const { configs, isLoading: configsLoading, error: configsError } = usePlayoffConfigs();
    const { brackets, incomingMap, isLoading: loadingBrackets } = usePlayoffBrackets(selectedSeasonId ?? null);

    const { matches } = useAllMatches();
    const { teams } = useTeams();

    const completedCount = useMemo(() => {
        if (brackets.length === 0) return 0;
        const bracketMatchIds = new Set(brackets.map((b) => b.match_id));
        return matches.filter((m) => bracketMatchIds.has(m.id) && m.status === "completed").length;
    }, [brackets, matches]);

    const selectedSeason = allSeasons.find((s) => s.id === selectedSeasonId);
    const playoffMatches = useMemo(
        () => matches.filter((m) => m.season_id === selectedSeasonId && m.match_type === "playoffs"),
        [matches, selectedSeasonId],
    );
    const hasPlayoffStarted = selectedSeason?.playoff_started || false;

    const seasonIdValue = selectedSeasonId ?? "";
    const regionIdValue = selectedRegionId ?? "";
    const { counts: contestCounts, error: contestCountsError } = useBracketContestCounts(
        selectedSeasonId ?? null,
        isResetDialogOpen && isSuperAdmin,
    );
    const contestCountReady = !!contestCounts || !!contestCountsError;

    const seasonConfig = configs.find((c) => c.id === selectedSeason?.playoff_config_id);
    const templateKey = seasonConfig?.template;
    const seasonTemplate =
        templateKey && templateKey in templates
            ? templates[templateKey as keyof typeof templates]
            : null;
    const totalTeams = seasonTemplate?.teams ?? 0;

    const handleGenerateBracket = async () => {
        if (!seasonIdValue) {
            toast.error("No season selected");
            return;
        }

        setIsProcessing(true);
        const result = await generateBracket({
            seasonId: seasonIdValue,
            seedOrder: customSeedOrder ?? undefined,
        });

        if (!result.ok) {
            clientLogger.error("PlayoffManagementPage", "Generate bracket failed", { seasonId: seasonIdValue, error: result.error });
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            setIsProcessing(false);
            return;
        }

        toast.success("Playoff bracket generated successfully");
        await Promise.all([mutate("seasons"), mutate("matches")]);
        setIsProcessing(false);
    };

    const handleResetBrackets = async () => {
        if (!seasonIdValue) {
            toast.error("No season selected");
            return;
        }

        setIsProcessing(true);
        const result = await resetBrackets(seasonIdValue);

        if (!result.ok) {
            clientLogger.error("PlayoffManagementPage", "Reset brackets failed", { seasonId: seasonIdValue, error: result.error });
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            setIsProcessing(false);
            return;
        }

        const deleted = result.value;
        toast.success(
            deleted > 0
                ? `Playoff brackets reset. ${deleted} bracket contest ${deleted === 1 ? "entry" : "entries"} deleted`
                : "Playoff brackets reset successfully",
        );
        setIsResetDialogOpen(false);
        await Promise.all([mutate("seasons"), mutate("matches")]);
        setIsProcessing(false);
    };

    const handleConfirmReadvance = async () => {
        if (!readvanceMatchId || !seasonIdValue) return;

        setIsProcessing(true);
        const result = await readvancePlayoffMatch(readvanceMatchId, seasonIdValue);

        if (!result.ok) {
            clientLogger.error("PlayoffManagementPage", "Re-advance match failed", { matchId: readvanceMatchId, error: result.error });
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            setIsProcessing(false);
            return;
        }

        toast.success("Winner re-advanced into the next bracket");
        setReadvanceMatchId(null);
        await Promise.all([mutate("seasons"), mutate("matches")]);
        setIsProcessing(false);
    };

    return (
        <div className="admin-container">
            <div className="admin-section">
                <AdminPageHeader
                    icon={Trophy}
                    title="Playoff Brackets"
                    description="Generate and manage playoff brackets"
                />

                {selectedSeason && (
                    <div className="mb-3">
                        <StandingsHiddenToggle season={selectedSeason} />
                    </div>
                )}

                {seasonIdValue && (
                    <div className="panel p-4 sm:p-6 mb-6 border-l-4 border-l-primary/30">
                        {hasPlayoffStarted && (
                            <p className="mb-3 text-sm text-muted-foreground">
                                Playoff config: <span className="font-semibold text-foreground">{seasonConfig?.name ?? "None"}</span>. Reset the bracket to change it.
                            </p>
                        )}

                        {!hasPlayoffStarted && (
                            <div className="space-y-3">
                                <PlayoffConfigPicker
                                    seasonId={seasonIdValue}
                                    selectedId={selectedSeason?.playoff_config_id ?? null}
                                    configs={configs}
                                    isLoading={configsLoading}
                                    error={configsError}
                                    disabled={isProcessing}
                                    onSelect={() => setCustomSeedOrder(null)}
                                />
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    <Button
                                        onClick={handleGenerateBracket}
                                        disabled={isProcessing || brackets.length > 0}
                                        className="flex-1 rounded-sm bg-primary hover:bg-primary/90"
                                    >
                                        {isProcessing ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <Trophy className="mr-2 h-4 w-4" />
                                                Generate Playoff Bracket
                                            </>
                                        )}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => setIsSeedDialogOpen(true)}
                                        disabled={isProcessing || brackets.length > 0 || totalTeams === 0}
                                        className="rounded-sm sm:w-auto"
                                    >
                                        <ListOrdered className="mr-2 h-4 w-4" />
                                        Custom Seed
                                    </Button>
                                </div>
                                {customSeedOrder && (
                                    <div className="flex items-center justify-between rounded-sm bg-primary/5 border border-primary/20 px-3 py-2">
                                        <span className="text-xs text-muted-foreground">
                                            Custom seeding set for {customSeedOrder.length} teams — this order will be used on generate.
                                        </span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setCustomSeedOrder(null)}
                                            className="h-7 rounded-sm text-xs"
                                        >
                                            <X className="mr-1 h-3 w-3" />
                                            Clear
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}

                        {hasPlayoffStarted && isSuperAdmin && (
                            <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
                                <AlertDialogTrigger asChild>
                                    <Button
                                        variant="destructive"
                                        disabled={isProcessing || brackets.length === 0}
                                        className="w-full rounded-sm"
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Reset Playoff Brackets
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="rounded-sm">
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Reset Playoff Brackets?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This will permanently delete all playoff matches, brackets, and related data for this season.
                                            This action cannot be undone. You will need to regenerate the bracket after reset.
                                        </AlertDialogDescription>
                                        <p className="text-sm text-muted-foreground">
                                            {!contestCountReady && "Counting bracket contest entries..."}
                                            {contestCountsError && "Bracket contest entries could not be counted. All of them are deleted with the bracket."}
                                            {contestCounts && contestCounts.published + contestCounts.drafts === 0 && "No bracket contest entries for this season."}
                                            {contestCounts && contestCounts.published + contestCounts.drafts > 0 && (
                                                <>
                                                    Also deletes{" "}
                                                    <span className="font-semibold text-foreground">
                                                        {contestCounts.published} published {contestCounts.published === 1 ? "bracket" : "brackets"}
                                                    </span>
                                                    {" and "}
                                                    <span className="font-semibold text-foreground">
                                                        {contestCounts.drafts} {contestCounts.drafts === 1 ? "draft" : "drafts"}
                                                    </span>
                                                    {" from the bracket contest."}
                                                </>
                                            )}
                                        </p>
                                    </AlertDialogHeader>
                                    {completedCount > 0 && (
                                        <div className="flex gap-3 rounded-sm border border-destructive/40 bg-destructive/10 p-3">
                                            <AlertTriangle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
                                            <div className="space-y-1 text-xs">
                                                <p className="font-medium text-destructive">
                                                    {completedCount} playoff {completedCount === 1 ? "match has" : "matches have"} already been completed.
                                                </p>
                                                <p className="text-muted-foreground">
                                                    Their scores, set results, box-score stats, and assigned officials will be
                                                    deleted along with the bracket. There is no undo and no revert — the results
                                                    must be re-entered or re-synced from the sheet after regenerating.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                    <AlertDialogFooter>
                                        <AlertDialogCancel className="rounded-sm">Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={handleResetBrackets}
                                            disabled={isProcessing || !contestCountReady}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-sm"
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Resetting...
                                                </>
                                            ) : (
                                                "Reset Brackets"
                                            )}
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </div>
                )}

                {seasonIdValue && selectedSeason && (
                    <BracketContestControl
                        key={`${seasonIdValue}:${selectedSeason.bracket_contest_closes_at ?? ""}`}
                        seasonId={seasonIdValue}
                        season={selectedSeason}
                        playoffMatches={playoffMatches}
                    />
                )}

                {loadingBrackets ? (
                    <div className="panel p-12 border-l-4 border-l-primary/30">
                        <div className="flex flex-col items-center justify-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">Loading bracket...</p>
                        </div>
                    </div>
                ) : seasonIdValue && brackets.length > 0 ? (
                    <PlayoffBracketDisplay brackets={brackets} incomingMap={incomingMap} teams={teams} matches={matches} regionCode={selectedRegionCode} linkContext="admin" isSuperAdmin={isSuperAdmin} onReadvanceMatch={setReadvanceMatchId} />
                ) : seasonIdValue && !isProcessing ? (
                    <div className="panel p-12 border-l-4 border-l-muted">
                        <p className="text-sm text-muted-foreground text-center">
                            {hasPlayoffStarted ? "No brackets found" : "Click 'Generate Playoff Bracket' to create the bracket structure"}
                        </p>
                    </div>
                ) : !seasonIdValue ? (
                    <div className="panel p-16 bg-gradient-to-br from-muted/30 to-transparent">
                        <div className="text-center space-y-3">
                            <Trophy className="h-12 w-12 text-muted-foreground/40 mx-auto" />
                            <p className="text-sm text-muted-foreground font-medium">
                                Select a season in the navbar to manage playoffs
                            </p>
                        </div>
                    </div>
                ) : null}
            </div>

            <AlertDialog
                open={readvanceMatchId !== null}
                onOpenChange={(open) => { if (!open) setReadvanceMatchId(null); }}
            >
                <AlertDialogContent className="rounded-sm">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Re-advance this match?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Re-runs advancement for this completed match, slotting its winner (and loser, for
                            double-elimination) into the next bracket. Only the destination slot fed by this match is
                            filled — the opposing team already in the next bracket is left untouched. Use this to
                            recover a bracket that a sync failed to advance.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-sm" disabled={isProcessing}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleConfirmReadvance}
                            className="rounded-sm bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Re-advancing...
                                </>
                            ) : (
                                "Re-advance"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {seasonIdValue && seasonTemplate && (
                <SeedChooserDialog
                    open={isSeedDialogOpen}
                    onOpenChange={setIsSeedDialogOpen}
                    seasonId={seasonIdValue}
                    regionId={regionIdValue}
                    template={seasonTemplate}
                    initialSeedOrder={customSeedOrder}
                    onConfirm={(seedOrder) => {
                        setCustomSeedOrder(seedOrder);
                        setIsSeedDialogOpen(false);
                    }}
                />
            )}
        </div>
    );
}
