import type {TeamWithRegion} from "@/server/domains/team";
import type {PredictionStats} from "@/shared/bracketContest/predictionStats";
import {formatShare, PlacementIdentifier, ShareGrid, ShareGridSkeleton, TeamOption} from "./PredictionBlocks";

type Props = {stats: PredictionStats; entries: number; teamsById: Map<string, TeamWithRegion>};

export function PredictionsByPlacement({stats, entries, teamsById}: Props) {
    const rows = new Map(stats.byPlacement.map((row) => [row.groupKey, row.teams]));
    return (
        <ShareGrid
            tables={stats.groups.map((group) => ({
                key: group.key,
                label: `Teams picked for ${group.label}`,
                identifier: <PlacementIdentifier label={group.label} />,
                lines: (rows.get(group.key) ?? []).map(({teamId, count}) => ({
                    key: teamId,
                    name: <TeamOption team={teamsById.get(teamId)} />,
                    count,
                    share: formatShare(count, Math.round((count * 100) / entries)),
                })),
            }))}
        />
    );
}

export function PredictionsByPlacementSkeleton() {
    return <ShareGridSkeleton tables={6} team={false} />;
}
