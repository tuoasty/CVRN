export type Side = "home" | "away";

export type SlotSource =
    | {kind: "entry"; teamId: string | null; seed: number | null}
    | {kind: "feed"; from: string; result: "winner" | "loser"};

export interface PickNode {
    id: string;
    matchId: string;
    round: string;
    group: "upper" | "lower";
    matchCode: string;
    home: SlotSource;
    away: SlotSource;
}

export interface PickGraph {
    nodes: Map<string, PickNode>;
    order: string[];
}

export type Picks = Readonly<Record<string, string>>;

export interface ResolvedSlots {
    home: string | null;
    away: string | null;
}

export interface GraphBracket {
    id: string;
    match_id: string;
    round: string;
    playoff_group: string | null;
    seed_home: number | null;
    seed_away: number | null;
    next_bracket_id: string | null;
    winner_position: string | null;
    loser_next_bracket_id: string | null;
    loser_position: string | null;
}

export interface GraphMatch {
    id: string;
    match_code: string | null;
    home_team_id: string | null;
    away_team_id: string | null;
}

export type PickIssue =
    | {bracketId: string; reason: "unknown_bracket"}
    | {bracketId: string; reason: "unresolved"}
    | {bracketId: string; reason: "not_in_match"}
    | {bracketId: string; reason: "missing"};

export type ClickResult =
    | {kind: "ignored"}
    | {kind: "applied"; picks: Picks}
    | {kind: "confirm"; picks: Picks; dropped: string[]};

export const RESET_ROUND = "bracket_reset";
export const GRAND_FINAL_ROUND = "grand_final";

function isSide(value: string | null): value is Side {
    return value === "home" || value === "away";
}

export function buildPickGraph(brackets: readonly GraphBracket[], matches: readonly GraphMatch[]): PickGraph {
    const matchById = new Map(matches.map((m) => [m.id, m]));
    const incoming = new Map<string, Partial<Record<Side, SlotSource>>>();

    for (const b of brackets) {
        if (b.next_bracket_id && isSide(b.winner_position)) {
            const target = incoming.get(b.next_bracket_id) ?? {};
            target[b.winner_position] = {kind: "feed", from: b.id, result: "winner"};
            incoming.set(b.next_bracket_id, target);
        }
        if (b.loser_next_bracket_id && isSide(b.loser_position)) {
            const target = incoming.get(b.loser_next_bracket_id) ?? {};
            target[b.loser_position] = {kind: "feed", from: b.id, result: "loser"};
            incoming.set(b.loser_next_bracket_id, target);
        }
    }

    const nodes = new Map<string, PickNode>();
    for (const b of brackets) {
        const match = matchById.get(b.match_id);
        const feeds = incoming.get(b.id) ?? {};
        nodes.set(b.id, {
            id: b.id,
            matchId: b.match_id,
            round: b.round,
            group: b.playoff_group === "lower" ? "lower" : "upper",
            matchCode: match?.match_code ?? "",
            home: feeds.home ?? {kind: "entry", teamId: match?.home_team_id ?? null, seed: b.seed_home},
            away: feeds.away ?? {kind: "entry", teamId: match?.away_team_id ?? null, seed: b.seed_away},
        });
    }

    return {nodes, order: topologicalOrder(nodes)};
}

function feedSources(node: PickNode): string[] {
    const sources: string[] = [];
    if (node.home.kind === "feed") sources.push(node.home.from);
    if (node.away.kind === "feed") sources.push(node.away.from);
    return sources;
}

function topologicalOrder(nodes: Map<string, PickNode>): string[] {
    const pending = new Map<string, number>();
    const dependents = new Map<string, string[]>();
    for (const node of nodes.values()) {
        const sources = feedSources(node).filter((s) => nodes.has(s));
        pending.set(node.id, sources.length);
        for (const s of sources) dependents.set(s, [...(dependents.get(s) ?? []), node.id]);
    }

    const queue = [...nodes.keys()].filter((id) => pending.get(id) === 0);
    const order: string[] = [];
    while (queue.length > 0) {
        const id = queue.shift()!;
        order.push(id);
        for (const next of dependents.get(id) ?? []) {
            const left = (pending.get(next) ?? 0) - 1;
            pending.set(next, left);
            if (left === 0) queue.push(next);
        }
    }
    return order;
}

function validPick(slots: ResolvedSlots, teamId: string | undefined): teamId is string {
    return !!teamId && !!slots.home && !!slots.away && (teamId === slots.home || teamId === slots.away);
}

export function resolveSlots(graph: PickGraph, picks: Picks): Map<string, ResolvedSlots> {
    const slots = new Map<string, ResolvedSlots>();

    const resolveSource = (source: SlotSource): string | null => {
        if (source.kind === "entry") return source.teamId;
        const fromSlots = slots.get(source.from);
        if (!fromSlots) return null;
        const pick = picks[source.from];
        if (!validPick(fromSlots, pick)) return null;
        if (source.result === "winner") return pick;
        return pick === fromSlots.home ? fromSlots.away : fromSlots.home;
    };

    for (const id of graph.order) {
        const node = graph.nodes.get(id)!;
        const resolved = {home: resolveSource(node.home), away: resolveSource(node.away)};
        if (node.round === RESET_ROUND && !resetNeededFrom(graph, slots, picks)) {
            slots.set(id, {home: null, away: null});
        } else {
            slots.set(id, resolved);
        }
    }
    return slots;
}

export function grandFinalId(graph: PickGraph): string | null {
    for (const node of graph.nodes.values()) if (node.round === GRAND_FINAL_ROUND) return node.id;
    return null;
}

function resetNeededFrom(graph: PickGraph, slots: Map<string, ResolvedSlots>, picks: Picks): boolean {
    const gf = grandFinalId(graph);
    if (!gf) return true;
    const gfSlots = slots.get(gf);
    if (!gfSlots) return false;
    const pick = picks[gf];
    return validPick(gfSlots, pick) && pick === gfSlots.away;
}

export function isResetNeeded(graph: PickGraph, picks: Picks): boolean {
    return resetNeededFrom(graph, resolveSlots(graph, picks), picks);
}

export function requiredNodeIds(graph: PickGraph, picks: Picks): string[] {
    const resetNeeded = isResetNeeded(graph, picks);
    return graph.order.filter((id) => resetNeeded || graph.nodes.get(id)!.round !== RESET_ROUND);
}

export function validatePicks(graph: PickGraph, picks: Picks, options: {complete: boolean}): PickIssue[] {
    const slots = resolveSlots(graph, picks);
    const issues: PickIssue[] = [];

    for (const [bracketId, teamId] of Object.entries(picks)) {
        const resolved = slots.get(bracketId);
        if (!resolved) {
            issues.push({bracketId, reason: "unknown_bracket"});
        } else if (!resolved.home || !resolved.away) {
            issues.push({bracketId, reason: "unresolved"});
        } else if (!validPick(resolved, teamId)) {
            issues.push({bracketId, reason: "not_in_match"});
        }
    }

    if (options.complete) {
        for (const id of requiredNodeIds(graph, picks)) {
            if (!(id in picks)) issues.push({bracketId: id, reason: "missing"});
        }
    }
    return issues;
}

export function prunePicks(graph: PickGraph, picks: Picks): {picks: Picks; dropped: string[]} {
    const kept: Record<string, string> = {...picks};
    const dropped: string[] = [];

    for (const id of Object.keys(kept)) {
        if (!graph.nodes.has(id)) {
            delete kept[id];
            dropped.push(id);
        }
    }

    for (const id of graph.order) {
        if (!(id in kept)) continue;
        const current = resolveSlots(graph, kept).get(id)!;
        if (!validPick(current, kept[id])) {
            delete kept[id];
            dropped.push(id);
        }
    }
    return {picks: kept, dropped};
}

export function applyClick(graph: PickGraph, picks: Picks, bracketId: string, teamId: string): ClickResult {
    const slots = resolveSlots(graph, picks).get(bracketId);
    if (!slots || !validPick(slots, teamId)) return {kind: "ignored"};

    const next: Record<string, string> = {...picks};
    if (picks[bracketId] === teamId) delete next[bracketId];
    else next[bracketId] = teamId;

    const pruned = prunePicks(graph, next);
    if (pruned.dropped.length === 0) return {kind: "applied", picks: pruned.picks};
    return {kind: "confirm", picks: pruned.picks, dropped: pruned.dropped};
}

export function entrySeeds(graph: PickGraph): Map<string, number> {
    const seeds = new Map<string, number>();
    for (const node of graph.nodes.values()) {
        for (const slot of [node.home, node.away]) {
            if (slot.kind === "entry" && slot.teamId && slot.seed != null) seeds.set(slot.teamId, slot.seed);
        }
    }
    return seeds;
}
