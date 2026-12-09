'use client';

import {useEffect, useMemo, useState} from 'react';
import {Button} from '@/app/components/ui/button';
import {Skeleton} from '@/app/components/ui/skeleton';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/app/components/ui/alert-dialog';
import {ViewTabs} from '@/app/components/filters/ViewTabs';
import {useAdminContextStore} from '@/app/stores/adminContextStore';
import {useAdminReady} from '@/app/admin/AdminReadyContext';
import {useSeasons} from '@/app/hooks/useSeasons';
import {useRegions} from '@/app/hooks/useRegions';
import {useSeasonPlayoffMatches, deleteMatchSheetConfig, clearMatchStats, publishStats} from '@/app/hooks/useMatchSheetConfigs';
import {useTeamsBySeason} from '@/app/hooks/useTeams';
import {getRegionTimezone} from '@/app/utils/timezoneOptions';
import {PlayoffMatchStatRow} from '@/server/domains/matchStats';
import {toast} from '@/app/utils/toast';
import {clientLogger} from '@/app/utils/clientLogger';
import AddMatchStatDialog from '@/app/features/matchStats/AddMatchStatDialog';
import SyncMatchStatsDialog from '@/app/features/matchStats/SyncMatchStatsDialog';
import {buildStatsView, type StatsRowModel, type StatsSection} from '@/app/features/matchStats/admin/buildStatsView';
import {StatsRow, todayKey, type StatsRowHandlers, type StatsTeam} from '@/app/features/matchStats/admin/StatsRow';

type Tab = 'all' | 'pending';

function RowsSkeleton() {
    return (
        <div className="mt-8 space-y-1">
            <Skeleton className="mb-4 h-7 w-40 rounded-sm" />
            {Array.from({length: 6}).map((_, i) => (
                <div key={i} className="grid grid-cols-[56px_minmax(0,1fr)_56px_minmax(0,1fr)_216px_168px] items-center gap-3 px-2 py-2.5">
                    <Skeleton className="h-3.5 w-9 rounded-sm" />
                    <div className="flex items-center justify-end gap-2.5"><Skeleton className="h-4 w-28 rounded-sm" /><Skeleton className="h-6 w-6 rounded-sm" /></div>
                    <Skeleton className="mx-auto h-5 w-9 rounded-sm" />
                    <div className="flex items-center gap-2.5"><Skeleton className="h-6 w-6 rounded-sm" /><Skeleton className="h-4 w-28 rounded-sm" /></div>
                    <Skeleton className="h-3.5 w-28 rounded-sm" />
                    <Skeleton className="ml-auto h-8 w-20 rounded-sm" />
                </div>
            ))}
        </div>
    );
}

function Empty({children}: {children: React.ReactNode}) {
    return <p className="mt-16 text-center text-sm text-muted-foreground">{children}</p>;
}

export default function AdminStatsPage() {
    const seasonId = useAdminContextStore(s => s.selectedSeasonId);
    const adminReady = useAdminReady();
    const {seasons} = useSeasons();
    const {regions} = useRegions();
    const season = seasons.find(s => s.id === seasonId);
    const region = regions.find(r => r.id === season?.region_id);
    const timeZone = getRegionTimezone(region?.code ?? '');

    const {matches, isLoading} = useSeasonPlayoffMatches(seasonId);
    const {teams} = useTeamsBySeason(seasonId);

    const [tab, setTab] = useState<Tab | null>(null);
    const [addTarget, setAddTarget] = useState<PlayoffMatchStatRow | null>(null);
    const [syncTarget, setSyncTarget] = useState<PlayoffMatchStatRow | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<PlayoffMatchStatRow | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [clearTarget, setClearTarget] = useState<PlayoffMatchStatRow | null>(null);
    const [clearing, setClearing] = useState(false);
    const [publishing, setPublishing] = useState(false);

    useEffect(() => {
        setTab(null);
    }, [seasonId]);

    const view = useMemo(() => buildStatsView(matches), [matches]);
    const activeTab: Tab = tab ?? (view.pendingCount > 0 ? 'pending' : 'all');

    const teamsById = useMemo(() => {
        const map = new Map<string, StatsTeam>();
        for (const t of teams) map.set(t.id, {id: t.id, name: t.name, logoUrl: t.logo_url, logoBgRemoved: t.logo_bg_removed});
        return map;
    }, [teams]);

    const teamName = useMemo(() => (id: string | null) => (id ? (teamsById.get(id)?.name ?? 'TBD') : 'TBD'), [teamsById]);
    const today = todayKey(timeZone);

    const handlers: StatsRowHandlers = {
        onAdd: setAddTarget,
        onSync: setSyncTarget,
        onClear: setClearTarget,
        onRemove: setDeleteTarget,
    };

    const handlePublish = async () => {
        setPublishing(true);
        try {
            const result = await publishStats();
            if (!result.ok) {
                toast.error(result.error.message);
                return;
            }
            toast.success('Public leaderboards and records refreshed');
        } catch (err) {
            clientLogger.error('AdminStatsPage', 'Exception publishing stats', {err});
            toast.error('Something went wrong');
        } finally {
            setPublishing(false);
        }
    };

    const handleClear = async () => {
        if (!clearTarget?.matchId) return;
        setClearing(true);
        try {
            const result = await clearMatchStats(clearTarget.matchId);
            if (!result.ok) {
                toast.error('Failed to clear', result.error.message);
                return;
            }
            toast.success('Match stats cleared');
            setClearTarget(null);
        } catch (err) {
            clientLogger.error('AdminStatsPage', 'Exception clearing match stats', {err});
            toast.error('Something went wrong');
        } finally {
            setClearing(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget?.configId) return;
        setDeleting(true);
        try {
            const result = await deleteMatchSheetConfig(deleteTarget.configId);
            if (!result.ok) {
                toast.error('Failed to remove', result.error.message);
                return;
            }
            toast.success('Stats sheet removed');
            setDeleteTarget(null);
        } catch (err) {
            clientLogger.error('AdminStatsPage', 'Exception deleting config', {err});
            toast.error('Something went wrong');
        } finally {
            setDeleting(false);
        }
    };

    const renderRow = (row: StatsRowModel, showRound = false) => (
        <StatsRow
            key={row.match.matchId}
            row={row}
            home={row.match.homeTeamId ? teamsById.get(row.match.homeTeamId) ?? null : null}
            away={row.match.awayTeamId ? teamsById.get(row.match.awayTeamId) ?? null : null}
            timeZone={timeZone}
            today={today}
            showRound={showRound}
            handlers={handlers}
        />
    );

    const renderSections = (sections: StatsSection[]) =>
        sections.map(section => (
            <section key={section.key} className="mt-10 first:mt-8">
                <h2 className="text-xl font-semibold tracking-tight">{section.label}</h2>
                {section.rounds.map(round => (
                    <div key={round.round} className="mt-4">
                        <h3 className="border-b border-border pb-2 text-sm font-semibold">{round.label}</h3>
                        <div className="mt-1">{round.rows.map(row => renderRow(row))}</div>
                    </div>
                ))}
            </section>
        ));

    const label = (text: string, count: number) => (
        <>
            {text}
            <span className="ml-1.5 font-mono text-xs tabular-nums text-muted-foreground">{count}</span>
        </>
    );

    return (
        <div className="admin-container">
            <div className="admin-section">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Match stats</h1>
                        {season && region ? (
                            <p className="mt-0.5 text-sm text-muted-foreground">{season.name} · {region.name}</p>
                        ) : seasonId ? (
                            <Skeleton className="mt-1.5 h-4 w-48 rounded-sm" />
                        ) : null}
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                        <Button onClick={handlePublish} disabled={publishing || !seasonId}>
                            {publishing ? 'Publishing...' : 'Publish to site'}
                        </Button>
                        <p className="max-w-xs text-right text-xs text-muted-foreground">
                            Syncing saves a match. Publishing refreshes the public leaderboards and records.
                        </p>
                    </div>
                </div>

                {!adminReady || (seasonId && isLoading && matches.length === 0) ? (
                    <RowsSkeleton />
                ) : !seasonId ? (
                    <Empty>Select a season in the navbar to manage match stats.</Empty>
                ) : view.totalCount === 0 ? (
                    <Empty>No playoff matches in this season yet. They show up here once the bracket is generated.</Empty>
                ) : (
                    <>
                        <ViewTabs
                            label="Match stats view"
                            className="mt-6"
                            tabs={[
                                {value: 'all', label: label('All', view.totalCount)},
                                {value: 'pending', label: label('Pending', view.pendingCount)},
                            ]}
                            value={activeTab}
                            onChange={setTab}
                        />

                        {activeTab === 'all' ? (
                            renderSections(view.all)
                        ) : (
                            <>
                                {view.pending.length > 0 ? (
                                    renderSections(view.pending)
                                ) : (
                                    <Empty>Every played playoff match has synced stats.</Empty>
                                )}
                                {view.upcoming.length > 0 && (
                                    <section className="mt-12">
                                        <h2 className="flex items-baseline gap-2.5 text-xl font-semibold tracking-tight">
                                            Upcoming
                                            <span className="font-mono text-xs font-normal tabular-nums text-muted-foreground">{view.upcoming.length}</span>
                                        </h2>
                                        <p className="mt-0.5 text-xs text-muted-foreground">Waiting on earlier results to decide a team</p>
                                        <div className="mt-3 border-t border-border pt-1">
                                            {view.upcoming.map(row => renderRow(row, true))}
                                        </div>
                                    </section>
                                )}
                            </>
                        )}
                    </>
                )}
            </div>

            <AddMatchStatDialog
                match={addTarget}
                teamName={teamName}
                onOpenChange={(open) => { if (!open) setAddTarget(null); }}
            />

            <SyncMatchStatsDialog
                match={syncTarget}
                teamName={teamName}
                onOpenChange={(open) => { if (!open) setSyncTarget(null); }}
            />

            <AlertDialog open={!!clearTarget} onOpenChange={(open) => { if (!open) setClearTarget(null); }}>
                <AlertDialogContent className="rounded-sm">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Clear match stats</AlertDialogTitle>
                        <AlertDialogDescription>
                            Delete every tracked box score for{' '}
                            <strong>{clearTarget?.matchCode ?? clearTarget?.round ?? 'this match'}</strong>?
                            {' '}This wipes all sets. The stats sheet stays attached, so you can re-sync afterward.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-sm" disabled={clearing}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="rounded-sm bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={handleClear}
                            disabled={clearing}
                        >
                            {clearing ? 'Clearing...' : 'Clear stats'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
                <AlertDialogContent className="rounded-sm">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove stats sheet</AlertDialogTitle>
                        <AlertDialogDescription>
                            Remove the stats sheet for{' '}
                            <strong>{deleteTarget?.matchCode ?? deleteTarget?.round ?? 'this match'}</strong>?
                            {deleteTarget?.synced && ' Synced stats already saved stay until re-synced or cleared.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-sm" disabled={deleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="rounded-sm bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={handleDelete}
                            disabled={deleting}
                        >
                            {deleting ? 'Removing...' : 'Remove'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
