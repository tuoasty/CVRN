import {
    grandFinalId,
    GRAND_FINAL_ROUND,
    isResetNeeded,
    type PickGraph,
    type Picks,
    resolveSlots,
    RESET_ROUND,
    type SlotSource,
} from "./pickGraph";

export const STAGE_VALUE = 240;
const PLACEMENT_SHARE = 0.25;
const FINAL_ROUNDS = new Set([GRAND_FINAL_ROUND, RESET_ROUND, "final", "third_place"]);

export type BandKey = string;

export interface Stage {
    round: string;
    nodeIds: string[];
    size: number;
    value: number;
}

export interface AliveStage extends Stage {
    eliminationNodeIds: string[];
}

export interface Band {
    key: BandKey;
    size: number;
    value: number;
}

export interface ScoringModel {
    entryTeams: string[];
    upperStages: Stage[];
    aliveStages: AliveStage[];
    bands: Band[];
    bandTotal: number;
    advancementMax: number;
    max: number;
    nodeCount: number;
}

export interface NodeOutcome {
    home: string | null;
    away: string | null;
    winner: string | null;
}

export type Outcomes = Map<string, NodeOutcome>;

export interface ResultMatch {
    id: string;
    status: string;
    home_team_id: string | null;
    away_team_id: string | null;
    home_sets_won: number | null;
    away_sets_won: number | null;
}

export type GradeReason =
    | "won"
    | "lost_to"
    | "cant_reach"
    | "not_played"
    | "no_reset_as_picked"
    | "no_reset_played"
    | "reset_played";

export interface NodeGrade {
    grade: "correct" | "incorrect" | "pending";
    reason: GradeReason;
    pick: string | null;
    winner: string | null;
}

export interface ActualState {
    outcomes: Outcomes;
    upperWinners: Map<string, Set<string>>;
    aliveCertain: Map<string, Set<string>>;
    bands: Map<string, BandKey>;
    canWin: (teamId: string, nodeId: string) => boolean;
    resetDecided: boolean;
    resetPlayed: boolean;
}

export interface EntryScore {
    points: number;
    upperPoints: number;
    alivePoints: number;
    placementPoints: number;
    correct: number;
    incorrect: number;
    pending: number;
    total: number;
    grades: Map<string, NodeGrade>;
}

function gcd(a: number, b: number): number {
    return b === 0 ? a : gcd(b, a % b);
}

function lcm(a: number, b: number): number {
    return (a * b) / gcd(a, b);
}

function loserOf(outcome: NodeOutcome): string | null {
    if (!outcome.winner) return null;
    return outcome.winner === outcome.home ? outcome.away : outcome.home;
}

function feedersOf(graph: PickGraph, nodeIds: readonly string[]): Set<string> {
    const seen = new Set<string>();
    const stack = [...nodeIds];
    while (stack.length > 0) {
        const id = stack.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const node = graph.nodes.get(id);
        if (!node) continue;
        for (const source of [node.home, node.away]) {
            if (source.kind === "feed") stack.push(source.from);
        }
    }
    return seen;
}

function loserTargets(graph: PickGraph): Set<string> {
    const targets = new Set<string>();
    for (const node of graph.nodes.values()) {
        for (const slot of [node.home, node.away]) {
            if (slot.kind === "feed" && slot.result === "loser") targets.add(slot.from);
        }
    }
    return targets;
}

function roundsInOrder(graph: PickGraph, ids: string[]): Map<string, string[]> {
    const index = new Map(graph.order.map((id, i) => [id, i]));
    const rounds = new Map<string, string[]>();
    for (const id of [...ids].sort((a, b) => index.get(a)! - index.get(b)!)) {
        const round = graph.nodes.get(id)!.round;
        rounds.set(round, [...(rounds.get(round) ?? []), id]);
    }
    return rounds;
}

export function isEliminationNode(graph: PickGraph, id: string, loserFed = loserTargets(graph)): boolean {
    const node = graph.nodes.get(id)!;
    return !FINAL_ROUNDS.has(node.round) && !loserFed.has(id);
}

export function buildScoringModel(graph: PickGraph): ScoringModel {
    const loserFed = loserTargets(graph);
    const entryTeams = new Set<string>();
    for (const node of graph.nodes.values()) {
        for (const slot of [node.home, node.away]) {
            if (slot.kind === "entry" && slot.teamId) entryTeams.add(slot.teamId);
        }
    }

    const all = [...graph.nodes.keys()];
    const upperIds = all.filter((id) => {
        const node = graph.nodes.get(id)!;
        return node.group === "upper" && !FINAL_ROUNDS.has(node.round);
    });
    const lowerIds = all.filter((id) => {
        const node = graph.nodes.get(id)!;
        return node.group === "lower" && !FINAL_ROUNDS.has(node.round);
    });

    const upperStages: Stage[] = [...roundsInOrder(graph, upperIds)].map(([round, nodeIds]) => ({
        round,
        nodeIds,
        size: nodeIds.length,
        value: STAGE_VALUE / nodeIds.length,
    }));

    const upperEliminations = upperIds.filter((id) => isEliminationNode(graph, id, loserFed));
    const eliminated: string[] = [...upperEliminations];
    const aliveStages: AliveStage[] = [];
    for (const [round, nodeIds] of roundsInOrder(graph, lowerIds)) {
        const roundEliminations = nodeIds.filter((id) => isEliminationNode(graph, id, loserFed));
        if (roundEliminations.length === 0) continue;
        eliminated.push(...roundEliminations);
        const size = entryTeams.size - eliminated.length;
        aliveStages.push({round, nodeIds, eliminationNodeIds: [...eliminated], size, value: STAGE_VALUE / size});
    }

    const bandSizes: [BandKey, number][] = [];
    const eliminationIds = all.filter((id) => isEliminationNode(graph, id, loserFed));
    for (const [round, nodeIds] of roundsInOrder(graph, eliminationIds)) bandSizes.push([`out:${round}`, nodeIds.length]);
    if (all.some((id) => graph.nodes.get(id)!.round === "third_place")) bandSizes.push(["third_loser", 1], ["third_winner", 1]);
    bandSizes.push(["runner_up", 1], ["champion", 1]);

    const advancementMax = (upperStages.length + aliveStages.length) * STAGE_VALUE;
    const step = bandSizes.reduce((acc, [, size]) => lcm(acc, size), 1);
    const target = (advancementMax * PLACEMENT_SHARE) / bandSizes.length;
    const bandTotal = Math.max(step, Math.round(target / step) * step);
    const bands = bandSizes.map(([key, size]) => ({key, size, value: bandTotal / size}));

    return {
        entryTeams: [...entryTeams],
        upperStages,
        aliveStages,
        bands,
        bandTotal,
        advancementMax,
        max: advancementMax + bandTotal * bands.length,
        nodeCount: graph.nodes.size,
    };
}

export function actualOutcomes(graph: PickGraph, matches: readonly ResultMatch[]): Outcomes {
    const byId = new Map(matches.map((m) => [m.id, m]));
    const outcomes: Outcomes = new Map();
    for (const node of graph.nodes.values()) {
        const match = byId.get(node.matchId);
        const home = match?.home_team_id ?? null;
        const away = match?.away_team_id ?? null;
        const done = match?.status === "completed" && !!home && !!away;
        const winner = done ? ((match!.home_sets_won ?? 0) > (match!.away_sets_won ?? 0) ? home : away) : null;
        outcomes.set(node.id, {home, away, winner});
    }
    return outcomes;
}

export function predictedOutcomes(graph: PickGraph, picks: Picks): Outcomes {
    const slots = resolveSlots(graph, picks);
    const outcomes: Outcomes = new Map();
    for (const [id, resolved] of slots) {
        const pick = picks[id];
        const valid = !!pick && !!resolved.home && !!resolved.away && (pick === resolved.home || pick === resolved.away);
        outcomes.set(id, {home: resolved.home, away: resolved.away, winner: valid ? pick : null});
    }
    return outcomes;
}

function resetIds(graph: PickGraph): {gf: string | null; reset: string | null} {
    let reset: string | null = null;
    for (const node of graph.nodes.values()) if (node.round === RESET_ROUND) reset = node.id;
    return {gf: grandFinalId(graph), reset};
}

export function bandsFrom(graph: PickGraph, outcomes: Outcomes): Map<string, BandKey> {
    const loserFed = loserTargets(graph);
    const bands = new Map<string, BandKey>();
    const setFinal = (outcome: NodeOutcome | undefined) => {
        if (!outcome?.winner) return;
        bands.set(outcome.winner, "champion");
        const loser = loserOf(outcome);
        if (loser) bands.set(loser, "runner_up");
    };

    for (const node of graph.nodes.values()) {
        const outcome = outcomes.get(node.id);
        if (!outcome?.winner) continue;
        const loser = loserOf(outcome);
        if (isEliminationNode(graph, node.id, loserFed)) {
            if (loser) bands.set(loser, `out:${node.round}`);
        } else if (node.round === "third_place") {
            bands.set(outcome.winner, "third_winner");
            if (loser) bands.set(loser, "third_loser");
        } else if (node.round === "final") {
            setFinal(outcome);
        }
    }

    const {gf, reset} = resetIds(graph);
    const gfOutcome = gf ? outcomes.get(gf) : undefined;
    if (gfOutcome?.winner) {
        if (gfOutcome.winner === gfOutcome.home || !reset) setFinal(gfOutcome);
        else setFinal(outcomes.get(reset));
    }
    return bands;
}

function makeReach(graph: PickGraph, outcomes: Outcomes, resetDead: boolean, resetId: string | null) {
    const memo = new Map<string, boolean>();

    const canBeIn = (teamId: string, nodeId: string): boolean => {
        const key = `${teamId}|${nodeId}`;
        const cached = memo.get(key);
        if (cached !== undefined) return cached;
        memo.set(key, false);
        const node = graph.nodes.get(nodeId)!;
        const outcome = outcomes.get(nodeId)!;
        const result = slotReaches(teamId, node.home, outcome.home) || slotReaches(teamId, node.away, outcome.away);
        memo.set(key, result);
        return result;
    };

    const dead = (nodeId: string) => resetDead && nodeId === resetId;

    const canWin = (teamId: string, nodeId: string): boolean => {
        const outcome = outcomes.get(nodeId)!;
        if (outcome.winner) return outcome.winner === teamId;
        if (dead(nodeId)) return false;
        return canBeIn(teamId, nodeId);
    };

    const canLose = (teamId: string, nodeId: string): boolean => {
        const outcome = outcomes.get(nodeId)!;
        if (outcome.winner) return loserOf(outcome) === teamId;
        if (dead(nodeId)) return false;
        return canBeIn(teamId, nodeId);
    };

    function slotReaches(teamId: string, source: SlotSource, filled: string | null): boolean {
        if (filled) return filled === teamId;
        if (source.kind === "entry") return source.teamId === teamId;
        return source.result === "winner" ? canWin(teamId, source.from) : canLose(teamId, source.from);
    }

    return {canBeIn, canWin};
}

export function buildActualState(model: ScoringModel, graph: PickGraph, matches: readonly ResultMatch[]): ActualState {
    const outcomes = actualOutcomes(graph, matches);
    const {gf, reset} = resetIds(graph);
    const gfOutcome = gf ? outcomes.get(gf) : undefined;
    const resetDecided = !!gfOutcome?.winner;
    const resetPlayed = resetDecided && gfOutcome!.winner === gfOutcome!.away;
    const {canBeIn, canWin} = makeReach(graph, outcomes, resetDecided && !resetPlayed, reset);

    const upperWinners = new Map<string, Set<string>>();
    for (const stage of model.upperStages) {
        const winners = new Set<string>();
        for (const id of stage.nodeIds) {
            const winner = outcomes.get(id)!.winner;
            if (winner) winners.add(winner);
        }
        upperWinners.set(stage.round, winners);
    }

    const aliveCertain = new Map<string, Set<string>>();
    for (const stage of model.aliveStages) {
        const safe = new Set<string>();
        for (const team of model.entryTeams) {
            const certain = stage.eliminationNodeIds.every((id) => {
                const outcome = outcomes.get(id)!;
                if (outcome.winner) return loserOf(outcome) !== team;
                return !canBeIn(team, id);
            });
            if (certain) safe.add(team);
        }
        aliveCertain.set(stage.round, safe);
    }

    return {
        outcomes,
        upperWinners,
        aliveCertain,
        bands: bandsFrom(graph, outcomes),
        canWin,
        resetDecided,
        resetPlayed,
    };
}

function gradeNode(graph: PickGraph, actual: ActualState, nodeId: string, pick: string | null, predictedReset: boolean): NodeGrade {
    const outcome = actual.outcomes.get(nodeId)!;
    const node = graph.nodes.get(nodeId)!;

    if (node.round === RESET_ROUND) {
        if (actual.resetDecided && !actual.resetPlayed) {
            return predictedReset
                ? {grade: "incorrect", reason: "no_reset_played", pick, winner: null}
                : {grade: "correct", reason: "no_reset_as_picked", pick, winner: null};
        }
        if (actual.resetDecided && !predictedReset) {
            return {grade: "incorrect", reason: "reset_played", pick, winner: outcome.winner};
        }
        if (!predictedReset) return {grade: "pending", reason: "not_played", pick, winner: null};
    }

    if (outcome.winner) {
        return pick === outcome.winner
            ? {grade: "correct", reason: "won", pick, winner: outcome.winner}
            : {grade: "incorrect", reason: "lost_to", pick, winner: outcome.winner};
    }
    if (pick && actual.canWin(pick, nodeId)) return {grade: "pending", reason: "not_played", pick, winner: null};
    if (!pick) return {grade: "pending", reason: "not_played", pick, winner: null};
    return {grade: "incorrect", reason: "cant_reach", pick, winner: null};
}

export function scoreEntry(model: ScoringModel, graph: PickGraph, actual: ActualState, picks: Picks): EntryScore {
    const predicted = predictedOutcomes(graph, picks);

    let upperPoints = 0;
    for (const stage of model.upperStages) {
        const winners = actual.upperWinners.get(stage.round)!;
        for (const id of stage.nodeIds) {
            const winner = predicted.get(id)?.winner;
            if (winner && winners.has(winner)) upperPoints += stage.value;
        }
    }

    let alivePoints = 0;
    for (const stage of model.aliveStages) {
        const notAlive = new Set<string>();
        for (const id of stage.eliminationNodeIds) {
            const loser = loserOf(predicted.get(id)!);
            if (loser) notAlive.add(loser);
        }
        for (const id of feedersOf(graph, stage.eliminationNodeIds)) {
            const outcome = predicted.get(id)!;
            if (outcome.winner) continue;
            if (outcome.home) notAlive.add(outcome.home);
            if (outcome.away) notAlive.add(outcome.away);
        }
        for (const team of actual.aliveCertain.get(stage.round)!) {
            if (!notAlive.has(team)) alivePoints += stage.value;
        }
    }

    const bandValue = new Map(model.bands.map((b) => [b.key, b.value]));
    const predictedBands = bandsFrom(graph, predicted);
    let placementPoints = 0;
    for (const [team, band] of actual.bands) {
        if (predictedBands.get(team) === band) placementPoints += bandValue.get(band) ?? 0;
    }

    const predictedReset = isResetNeeded(graph, picks);
    const grades = new Map<string, NodeGrade>();
    let correct = 0;
    let incorrect = 0;
    let pending = 0;
    for (const id of graph.order) {
        const grade = gradeNode(graph, actual, id, predicted.get(id)?.winner ?? null, predictedReset);
        grades.set(id, grade);
        if (grade.grade === "correct") correct++;
        else if (grade.grade === "incorrect") incorrect++;
        else pending++;
    }

    return {
        points: upperPoints + alivePoints + placementPoints,
        upperPoints,
        alivePoints,
        placementPoints,
        correct,
        incorrect,
        pending,
        total: graph.nodes.size,
        grades,
    };
}

export function rankEntries<T extends {points: number}>(
    entries: readonly T[],
    nameOf: (entry: T) => string,
): (T & {rank: number; ahead: number})[] {
    const sorted = [...entries].sort((a, b) => b.points - a.points || nameOf(a).localeCompare(nameOf(b)));
    let rank = 0;
    return sorted.map((entry, i) => {
        if (i === 0 || sorted[i - 1].points !== entry.points) rank = i + 1;
        return {...entry, rank, ahead: rank - 1};
    });
}
