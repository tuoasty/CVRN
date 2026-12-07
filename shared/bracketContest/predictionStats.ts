import {entrySeeds, type PickGraph, type Picks} from "./pickGraph";
import {type BandKey, bandsFrom, predictedOutcomes, type ScoringModel} from "./scoring";

export interface PlacementGroup {
    key: BandKey;
    label: string;
    first: number;
    last: number;
    size: number;
}

export interface PlacementRow {
    groupKey: BandKey;
    teams: {teamId: string; count: number}[];
}

export interface PredictionStats {
    groups: PlacementGroup[];
    byPlacement: PlacementRow[];
}

function ordinal(place: number): string {
    const teens = place % 100 >= 11 && place % 100 <= 13;
    const suffix = teens ? "th" : ["th", "st", "nd", "rd"][place % 10] ?? "th";
    return `${place}${suffix}`;
}

export function placementGroups(model: ScoringModel): PlacementGroup[] {
    let first = 1;
    return [...model.bands].reverse().map(({key, size}) => {
        const last = first + size - 1;
        const label = size === 1 ? ordinal(first) : `${ordinal(first)}-${ordinal(last)}`;
        const group = {key, label, first, last, size};
        first = last + 1;
        return group;
    });
}

export function averageFinish(groups: readonly PlacementGroup[], counts: Readonly<Record<BandKey, number>>): number | null {
    let placed = 0;
    let places = 0;
    for (const group of groups) {
        const count = counts[group.key] ?? 0;
        placed += count;
        places += count * ((group.first + group.last) / 2);
    }
    return placed === 0 ? null : places / placed;
}

export function buildPredictionStats(model: ScoringModel, graph: PickGraph, picksPerEntry: readonly Picks[]): PredictionStats {
    const groups = placementGroups(model);
    const counts = new Map<string, Record<BandKey, number>>(
        model.entryTeams.map((teamId) => [teamId, Object.fromEntries(groups.map((g) => [g.key, 0]))]),
    );

    for (const picks of picksPerEntry) {
        for (const [teamId, band] of bandsFrom(graph, predictedOutcomes(graph, picks))) {
            const row = counts.get(teamId);
            if (row) row[band] += 1;
        }
    }

    const seeds = entrySeeds(graph);
    const seedOf = (teamId: string) => seeds.get(teamId) ?? Number.MAX_SAFE_INTEGER;
    const averages = new Map(
        model.entryTeams.map((teamId) => [teamId, averageFinish(groups, counts.get(teamId)!) ?? Number.MAX_SAFE_INTEGER]),
    );
    const byFinishThenSeed = (a: string, b: string) => averages.get(a)! - averages.get(b)! || seedOf(a) - seedOf(b);

    return {
        groups,
        byPlacement: groups.map((group) => ({
            groupKey: group.key,
            teams: model.entryTeams
                .map((teamId) => ({teamId, count: counts.get(teamId)![group.key]}))
                .filter((team) => team.count > 0)
                .sort((a, b) => b.count - a.count || byFinishThenSeed(a.teamId, b.teamId)),
        })),
    };
}
