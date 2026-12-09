"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import type {Match, PlayoffBracket} from "@/shared/types/db";
import type {TeamWithRegion} from "@/server/domains/team";
import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {useAccount} from "@/app/components/account/AccountMenu";
import {buildLoginHref} from "@/app/components/account/loginHref";
import {Button} from "@/app/components/ui/button";
import {BracketCanvas} from "@/app/features/playoffs/BracketCanvas";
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
import {publishMyBracketDraft, saveMyBracketContest, useMyBracketContest} from "@/app/hooks/useBracketContest";
import {useLeaveGuard} from "@/app/hooks/useLeaveGuard";
import {getBracketContestStatus, type BracketContestStatus} from "@/shared/bracketContest/status";
import {
    applyClick,
    buildPickGraph,
    entrySeeds,
    isResetNeeded,
    type PickGraph,
    type Picks,
    prunePicks,
    requiredNodeIds,
    resolveSlots,
    validatePicks,
} from "@/shared/bracketContest/pickGraph";
import {toast} from "@/app/utils/toast";
import {errorCodeToUserMessage} from "@/app/lib/errorMessages";
import {clientLogger} from "@/app/utils/clientLogger";
import {MAX_TIMEOUT_MS} from "./formatContestTime";
import {PickMatchCard, PickMatchCardSkeleton, sourceLabel, type PickRow} from "./PickMatchCard";
import {PickRounds} from "./PickRounds";
import {GradedBracket, OwnGradedSkeleton} from "./GradedBracket";
import {LeaderboardButton} from "./LeaderboardButton";
import {ShareBracketButton} from "./ShareBracketButton";

type Props = {
    brackets: PlayoffBracket[];
    matches: Match[];
    teams: TeamWithRegion[];
};

const EMPTY: Picks = {};

const NOT_SETTLED = () => false;

type PendingClear = {bracketId: string; picks: Picks; dropped: string[]};

function joinCodes(codes: string[]): string {
    if (codes.length <= 1) return codes.join("");
    return `${codes.slice(0, -1).join(", ")} and ${codes[codes.length - 1]}`;
}

function samePicks(a: Picks, b: Picks): boolean {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

function useContestStatus(playoffStarted: boolean, closesAt: string | null): [BracketContestStatus | null, () => void] {
    const [now, setNow] = useState<number | null>(null);
    const [closedByServer, setClosedByServer] = useState(false);

    useEffect(() => {
        const first = setTimeout(() => setNow(Date.now()), 0);
        const ms = closesAt ? Date.parse(closesAt) - Date.now() : 0;
        const flip = ms > 0 && ms <= MAX_TIMEOUT_MS ? setTimeout(() => setNow(Date.now()), ms + 50) : undefined;
        return () => {
            clearTimeout(first);
            if (flip) clearTimeout(flip);
        };
    }, [closesAt]);

    const markClosed = useCallback(() => setClosedByServer(true), []);
    const status = now === null
        ? null
        : closedByServer
            ? "closed"
            : getBracketContestStatus({playoff_started: playoffStarted, bracket_contest_closes_at: closesAt}, now);
    return [status, markClosed];
}

export function BracketPicker({brackets, matches, teams}: Props) {
    const {season} = useSeasonContext();
    const router = useRouter();
    const account = useAccount();
    const [status, markClosed] = useContestStatus(season.playoff_started, season.bracket_contest_closes_at);
    const signedIn = !!account;
    const {entry, loaded, error: loadError, mutate: reloadEntry} = useMyBracketContest(
        season.id,
        signedIn && status !== null && status !== "not_open",
    );

    const graph = useMemo(() => buildPickGraph(brackets, matches), [brackets, matches]);
    const seeds = useMemo(() => entrySeeds(graph), [graph]);
    const teamsById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

    const savedPicks = entry?.picks ?? EMPTY;
    const base = useMemo(() => prunePicks(graph, savedPicks), [graph, savedPicks]);
    const [working, setWorking] = useState<Picks | null>(null);
    const [saving, setSaving] = useState(false);
    const [pending, setPending] = useState<PendingClear | null>(null);
    const [leaveHref, setLeaveHref] = useState<string | null>(null);

    const picks = working ?? base.picks;
    const dirty = !samePicks(picks, savedPicks);
    const changed = status === "open" && working !== null && dirty;
    const published = entry?.status === "published";
    const editable = signedIn && status === "open" && loaded && !saving;

    const slots = useMemo(() => resolveSlots(graph, picks), [graph, picks]);
    const required = useMemo(() => requiredNodeIds(graph, picks), [graph, picks]);
    const pickedCount = required.filter((id) => id in picks).length;
    const complete = useMemo(() => validatePicks(graph, picks, {complete: true}).length === 0, [graph, picks]);

    const visibleBrackets = useMemo(() => {
        const gf = brackets.find((b) => b.round === "grand_final");
        const hideReset = gf && gf.id in picks && !isResetNeeded(graph, picks);
        return hideReset ? brackets.filter((b) => b.round !== "bracket_reset") : brackets;
    }, [brackets, graph, picks]);

    const isSettled = useCallback((bracket: PlayoffBracket) => bracket.id in picks, [picks]);

    const handlePick = (bracketId: string, teamId: string) => {
        if (!editable) return;
        const result = applyClick(graph, picks, bracketId, teamId);
        if (result.kind === "applied") setWorking(result.picks);
        if (result.kind === "confirm") setPending({bracketId, picks: result.picks, dropped: result.dropped});
    };

    const confirmPending = () => {
        if (pending) setWorking(pending.picks);
        setPending(null);
    };

    const blockLeave = useCallback((href: string) => setLeaveHref(href), []);
    useLeaveGuard(changed, blockLeave);

    const save = async (publish: boolean): Promise<boolean> => {
        setSaving(true);
        const result = await saveMyBracketContest(season.id, picks, publish);
        setSaving(false);
        if (!result.ok) {
            clientLogger.error("BracketPicker", "Save bracket failed", {seasonId: season.id, error: result.error});
            if (result.error.code === "BRACKET_CONTEST_CLOSED") markClosed();
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            return false;
        }
        setWorking(null);
        toast.success(publish ? (published ? "Bracket republished" : "Bracket published") : "Draft saved");
        return true;
    };

    const draftComplete = useMemo(() => validatePicks(graph, savedPicks, {complete: true}).length === 0, [graph, savedPicks]);

    const publishDraft = async () => {
        setSaving(true);
        const result = await publishMyBracketDraft(season.id);
        setSaving(false);
        if (!result.ok) {
            clientLogger.error("BracketPicker", "Publish draft failed", {seasonId: season.id, error: result.error});
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            return;
        }
        setWorking(null);
        toast.success("Bracket published");
    };

    const leave = (href: string) => {
        setLeaveHref(null);
        router.push(href);
    };

    const saveAndLeave = async () => {
        if (!leaveHref) return;
        const href = leaveHref;
        if (await save(published)) leave(href);
        else setLeaveHref(null);
    };

    const discardAndLeave = () => {
        if (!leaveHref) return;
        setWorking(null);
        leave(leaveHref);
    };

    const renderMatch = (bracket: PlayoffBracket) => {
        const node = graph.nodes.get(bracket.id);
        if (!node) return null;
        const resolved = slots.get(bracket.id) ?? {home: null, away: null};
        const pick = picks[bracket.id];
        const resolvedBoth = !!resolved.home && !!resolved.away;

        const row = (side: "home" | "away"): PickRow => {
            const teamId = resolved[side];
            const source = node[side];
            return {
                teamId,
                team: teamId ? teamsById.get(teamId) : undefined,
                seed: teamId ? seeds.get(teamId) ?? null : null,
                source: sourceLabel(graph, source),
                state: !resolvedBoth || !teamId ? "pending" : !pick ? "open" : pick === teamId ? "picked" : "out",
                clickable: editable && resolvedBoth,
            };
        };

        const note = bracket.round === "bracket_reset" && !isResetNeeded(graph, picks) ? "if necessary" : undefined;

        return (
            <PickMatchCard
                matchCode={node.matchCode}
                rows={[row("home"), row("away")]}
                note={note}
                onPick={(teamId) => handlePick(bracket.id, teamId)}
            />
        );
    };

    const renderSkeleton = (bracket: PlayoffBracket) => (
        <PickMatchCardSkeleton matchCode={graph.nodes.get(bracket.id)?.matchCode ?? ""} />
    );

    const loginHref = typeof window === "undefined" ? "/auth/login" : buildLoginHref(window.location.pathname, window.location.search);

    if (status === "not_open") {
        return (
            <div className="page-wide py-6">
                <Header />
                <p className="mt-6 text-sm text-muted-foreground">The bracket contest is not open.</p>
            </div>
        );
    }

    if (signedIn && loadError && !loaded) {
        return (
            <div className="page-wide space-y-4 py-6">
                <Header />
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <p className="text-sm text-muted-foreground">Your bracket could not be loaded.</p>
                    <div className="flex gap-3">
                        <Button variant="outline" className="h-11 md:h-9" onClick={() => void reloadEntry()}>
                            Retry
                        </Button>
                        {status === "closed" && <LeaderboardButton />}
                    </div>
                </div>
            </div>
        );
    }

    if (status === "closed") {
        if (account === undefined || (signedIn && !loaded)) {
            return <OwnGradedSkeleton brackets={brackets} matches={matches} />;
        }
        if (published && entry) {
            return <GradedBracket own entryId={entry.id} brackets={brackets} matches={matches} teams={teams} />;
        }
        return (
            <div className="page-wide space-y-4 py-6">
                <Header />
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <p className="text-sm text-muted-foreground">
                        {!signedIn
                            ? "Sign in to see your bracket."
                            : !entry
                                ? "You did not enter."
                                : draftComplete
                                    ? "Your draft is not published. Publishing makes your Discord name, avatar and picks public."
                                    : "Your draft was not finished, so it cannot be published."}
                    </p>
                    <div className="flex gap-3">
                        {!signedIn && (
                            <Button asChild className="h-11 md:h-9">
                                <Link href={loginHref}>Sign in</Link>
                            </Button>
                        )}
                        {entry && draftComplete && (
                            <Button className="h-11 md:h-9" onClick={() => void publishDraft()} disabled={saving}>
                                Publish
                            </Button>
                        )}
                        <LeaderboardButton />
                    </div>
                </div>
            </div>
        );
    }

    if (status === null || account === undefined || (signedIn && !loaded)) {
        return (
            <>
                <div className="page-wide space-y-4 py-6">
                    <Header />
                    <div className="min-h-10" />
                </div>
                <div className="page-bleed hidden pb-6 md:block" aria-busy="true">
                    <BracketCanvas brackets={brackets} renderMatch={renderSkeleton} isSettled={NOT_SETTLED} />
                </div>
                <div className="page-wide pb-6 md:hidden" aria-busy="true">
                    <PickRounds brackets={brackets} renderMatch={renderSkeleton} isSettled={NOT_SETTLED} showProgress={false} />
                </div>
            </>
        );
    }

    return (
        <>
            <div className="page-wide space-y-4 py-6">
                <Header />
                <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-3">
                    <p className="text-sm text-muted-foreground">
                        {status === "open" && account === null && "Sign in with Discord to fill your bracket."}
                        {status === "open" && signedIn && (
                            <>
                                <span className="font-mono tabular-nums text-foreground">{pickedCount}/{required.length}</span>
                                {" picked"}
                                {entry && ` · ${published ? "Published" : "Draft saved"}`}
                                {dirty && " · Unsaved changes"}
                                {base.dropped.length > 0 && !working && ` · ${base.dropped.length} saved ${base.dropped.length === 1 ? "pick no longer fits" : "picks no longer fit"} the bracket`}
                            </>
                        )}
                    </p>
                    {status === "open" && account === null && (
                        <div className="flex gap-3">
                            <Button asChild className="h-11 md:h-9">
                                <Link href={loginHref}>Sign in</Link>
                            </Button>
                            <LeaderboardButton />
                        </div>
                    )}
                    {status === "open" && signedIn && (
                        <div className="flex flex-wrap gap-3">
                            {!published && (
                                <Button variant="outline" onClick={() => void save(false)} disabled={saving || !dirty}>
                                    Save draft
                                </Button>
                            )}
                            <Button onClick={() => void save(true)} disabled={saving || !complete || (published && !dirty)}>
                                {published ? "Republish" : "Publish"}
                            </Button>
                            {published && entry && <ShareBracketButton entryId={entry.id} />}
                            <LeaderboardButton />
                        </div>
                    )}
                </div>
                {status === "open" && signedIn && (
                    <p className="text-[13px] text-muted-foreground">Once you publish, your Discord name, avatar and picks are public on the leaderboard.</p>
                )}
            </div>
            <div className="page-bleed hidden pb-6 md:block">
                <BracketCanvas brackets={visibleBrackets} renderMatch={renderMatch} isSettled={isSettled} />
            </div>
            <div className="page-wide pb-6 md:hidden">
                <PickRounds brackets={visibleBrackets} renderMatch={renderMatch} isSettled={isSettled} />
            </div>
            <ClearPicksDialog graph={graph} pending={pending} onCancel={() => setPending(null)} onConfirm={confirmPending} />
            <LeaveDialog
                open={!!leaveHref}
                published={published}
                complete={complete}
                saving={saving}
                onKeepEditing={() => setLeaveHref(null)}
                onDiscard={discardAndLeave}
                onSave={() => void saveAndLeave()}
            />
        </>
    );
}

function Header() {
    const {season, region} = useSeasonContext();
    return (
        <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket contest</h1>
            <p className="mt-1 text-[13px] text-muted-foreground">{season.name} · {region.name}</p>
        </div>
    );
}

type ClearPicksDialogProps = {
    graph: PickGraph;
    pending: PendingClear | null;
    onCancel: () => void;
    onConfirm: () => void;
};

function ClearPicksDialog({graph, pending, onCancel, onConfirm}: ClearPicksDialogProps) {
    const count = pending?.dropped.length ?? 0;
    const noun = count === 1 ? "pick" : "picks";
    const code = pending ? graph.nodes.get(pending.bracketId)?.matchCode ?? "" : "";
    const codes = joinCodes((pending?.dropped ?? []).map((id) => graph.nodes.get(id)?.matchCode ?? ""));

    return (
        <AlertDialog open={!!pending} onOpenChange={(open) => !open && onCancel()}>
            <AlertDialogContent className="rounded-sm">
                <AlertDialogHeader>
                    <AlertDialogTitle>Clear {count} later {noun}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Changing {code} means your {noun} in {codes} no longer {count === 1 ? "fits" : "fit"}. Your other picks stay.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-sm">Cancel</AlertDialogCancel>
                    <AlertDialogAction className="rounded-sm" onClick={onConfirm}>
                        Clear {count} {noun}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

type LeaveDialogProps = {
    open: boolean;
    published: boolean;
    complete: boolean;
    saving: boolean;
    onKeepEditing: () => void;
    onDiscard: () => void;
    onSave: () => void;
};

function LeaveDialog({open, published, complete, saving, onKeepEditing, onDiscard, onSave}: LeaveDialogProps) {
    const canSave = !published || complete;
    return (
        <AlertDialog open={open} onOpenChange={(next) => !next && !saving && onKeepEditing()}>
            <AlertDialogContent className="rounded-sm">
                <AlertDialogHeader>
                    <AlertDialogTitle>Leave with unsaved picks?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {published
                            ? complete
                                ? "Your published bracket still has the old picks. Republish to keep these changes."
                                : "Your published bracket still has the old picks. Pick every match to republish, or discard these changes."
                            : "Your changes are not in your saved draft yet."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-sm" disabled={saving}>Keep editing</AlertDialogCancel>
                    <Button variant="outline" className="rounded-sm" onClick={onDiscard} disabled={saving}>
                        Discard and leave
                    </Button>
                    {canSave && (
                        <Button className="rounded-sm" onClick={onSave} disabled={saving}>
                            {saving ? "Saving..." : published ? "Republish and leave" : "Save draft and leave"}
                        </Button>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
