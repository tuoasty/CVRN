"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import type {Match} from "@/shared/types/db";
import {getBracketContestStatus, type BracketContestSeason} from "@/shared/bracketContest/status";
import {saveBracketContestClose} from "@/app/hooks/useBracketContest";
import {Button} from "@/app/components/ui/button";
import {Input} from "@/app/components/ui/input";
import {Label} from "@/app/components/ui/label";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/app/components/ui/alert-dialog";
import {toast} from "@/app/utils/toast";
import {errorCodeToUserMessage} from "@/app/lib/errorMessages";
import {clientLogger} from "@/app/utils/clientLogger";
import {formatContestTime as formatTime, MAX_TIMEOUT_MS} from "@/app/features/bracketContest/formatContestTime";

type Props = {
    seasonId: string;
    season: BracketContestSeason;
    playoffMatches: Match[];
};

function toLocalInputValue(iso: string): string {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function buildWarnings(closeMs: number, now: number, playoffMatches: Match[]): string[] {
    if (closeMs <= now) {
        return ["This time has already passed. The contest closes the moment you save, every published bracket becomes public, and it can't reopen without a playoff bracket reset."];
    }
    if (playoffMatches.some((m) => m.status === "completed")) {
        return ["A playoff match has already been completed, so players could pick with results known."];
    }
    const scheduled = playoffMatches
        .map((m) => (m.scheduled_at ? Date.parse(m.scheduled_at) : NaN))
        .filter((ms) => !Number.isNaN(ms));
    if (scheduled.length === 0) return [];
    const earliest = Math.min(...scheduled);
    if (closeMs > earliest) {
        return [`The first playoff match is scheduled for ${formatTime(earliest)}, before this close time. Players could pick after it starts.`];
    }
    return [];
}

export function BracketContestControl({seasonId, season, playoffMatches}: Props) {
    const closesAt = season.bracket_contest_closes_at;
    const [now, setNow] = useState(() => Date.now());
    const [value, setValue] = useState(closesAt ? toLocalInputValue(closesAt) : "");
    const [warnings, setWarnings] = useState<string[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!closesAt) return;
        const ms = Date.parse(closesAt) - Date.now();
        if (ms > MAX_TIMEOUT_MS) return;
        const id = setTimeout(() => setNow(Date.now()), Math.max(0, ms + 50));
        return () => clearTimeout(id);
    }, [closesAt]);

    const status = getBracketContestStatus(season, now);
    const closeMs = value ? new Date(value).getTime() : NaN;
    const canSave = !Number.isNaN(closeMs) && !isSaving && (!closesAt || closeMs !== Date.parse(closesAt));
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const save = async (nextClosesAt: string | null) => {
        setIsSaving(true);
        const result = await saveBracketContestClose(seasonId, nextClosesAt);
        setIsSaving(false);
        setWarnings([]);
        setNow(Date.now());
        if (!result.ok) {
            clientLogger.error("BracketContestControl", "Save close time failed", {seasonId, error: result.error});
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            return;
        }
        toast.success(nextClosesAt ? "Close time saved" : "Close time cleared");
    };

    const handleSave = () => {
        if (Number.isNaN(closeMs)) return;
        const found = buildWarnings(closeMs, Date.now(), playoffMatches);
        if (found.length > 0) {
            setWarnings(found);
            return;
        }
        void save(new Date(closeMs).toISOString());
    };

    return (
        <section className="mb-8 space-y-3" aria-labelledby="bracket-contest-heading">
            <h2 id="bracket-contest-heading" className="text-sm font-semibold">Bracket contest</h2>

            {season.playoff_started && (
                <Link href="/admin/playoffs/leaderboard" className="inline-block text-sm underline underline-offset-4">
                    Leaderboard
                </Link>
            )}

            {!season.playoff_started && (
                <p className="text-sm text-muted-foreground">Generate the playoff bracket to set a contest close time.</p>
            )}
            {season.playoff_started && status === "not_open" && (
                <p className="text-sm text-muted-foreground">Not open. Set a close time to open the contest.</p>
            )}
            {status === "open" && closesAt && (
                <p className="text-sm">Open. Closes {formatTime(Date.parse(closesAt))}.</p>
            )}
            {status === "closed" && closesAt && (
                <p className="text-sm">
                    Closed {formatTime(Date.parse(closesAt))}. Every published bracket is public.
                    <span className="block text-muted-foreground">Reset the playoff bracket to reopen the contest.</span>
                </p>
            )}

            {status !== "closed" && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="space-y-1">
                        <Label htmlFor="bracket-contest-close">Close time ({timezone})</Label>
                        <Input
                            id="bracket-contest-close"
                            type="datetime-local"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            disabled={!season.playoff_started || isSaving}
                            className="sm:w-64"
                        />
                    </div>
                    <Button onClick={handleSave} disabled={!season.playoff_started || !canSave}>
                        {isSaving ? "Saving..." : status === "open" ? "Save close time" : "Open contest"}
                    </Button>
                    {status === "open" && (
                        <Button variant="outline" onClick={() => void save(null)} disabled={isSaving}>
                            Clear close time
                        </Button>
                    )}
                </div>
            )}

            <AlertDialog open={warnings.length > 0} onOpenChange={(open) => { if (!open) setWarnings([]); }}>
                <AlertDialogContent className="rounded-sm">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Save this close time?</AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="space-y-2">
                                {warnings.map((w) => <p key={w}>{w}</p>)}
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-sm" disabled={isSaving}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="rounded-sm"
                            disabled={isSaving}
                            onClick={(e) => {
                                e.preventDefault();
                                void save(new Date(closeMs).toISOString());
                            }}
                        >
                            {isSaving ? "Saving..." : "Save anyway"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}
