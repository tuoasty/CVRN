import type {TeamWithRegion} from "@/server/domains/team";
import {type PredictionStats, toWholePercents} from "@/shared/bracketContest/predictionStats";
import {formatShare, ShareGrid, ShareGridSkeleton, TeamIdentifier} from "./PredictionBlocks";

type Props = {stats: PredictionStats; entries: number; teamsById: Map<string, TeamWithRegion>};

export function PredictionsByTeam({stats, entries, teamsById}: Props) {
    const columns = [...stats.groups.map(({key, label}) => ({key, label})), {key: "no_pick", label: "No pick"}];

    return (
        <ShareGrid
            tables={stats.byTeam.map((row) => {
                const counts = [...stats.groups.map((group) => row.counts[group.key] ?? 0), row.noPick];
                const percents = toWholePercents(counts, entries);
                return {
                    key: row.teamId,
                    label: `Predicted finish for ${teamsById.get(row.teamId)?.name ?? "Unknown team"}`,
                    identifier: <TeamIdentifier team={teamsById.get(row.teamId)} />,
                    lines: columns.map((column, i) => ({
                        key: column.key,
                        name: column.label,
                        count: counts[i],
                        share: formatShare(counts[i], percents[i]),
                    })),
                };
            })}
        />
    );
}

export function PredictionsByTeamSkeleton() {
    return <ShareGridSkeleton tables={8} team />;
}
