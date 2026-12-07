import {templates} from "@/server/domains/playoff/helpers/playoffTemplates";
import type {PlayoffTemplate} from "@/server/domains/playoff/types";
import {buildPickGraph, type GraphBracket, type GraphMatch, type PickGraph, type Picks, resolveSlots} from "../pickGraph";

export function fromTemplate(template: PlayoffTemplate): {brackets: GraphBracket[]; matches: GraphMatch[]} {
    const all = [
        ...template.upper.flatMap((group) => group.matches.map((m) => ({round: group.round, playoffGroup: "upper", ...m}))),
        ...template.lower.flatMap((group) => group.matches.map((m) => ({round: group.round, playoffGroup: "lower", ...m}))),
    ];
    const brackets = new Map<string, GraphBracket>();
    const matches: GraphMatch[] = [];

    for (const m of all) {
        brackets.set(m.code, {
            id: m.code,
            match_id: `m-${m.code}`,
            round: m.round,
            playoff_group: m.playoffGroup,
            seed_home: m.home.type === "seed" ? m.home.value : null,
            seed_away: m.away.type === "seed" ? m.away.value : null,
            next_bracket_id: null,
            winner_position: null,
            loser_next_bracket_id: null,
            loser_position: null,
        });
        matches.push({
            id: `m-${m.code}`,
            match_code: m.code,
            home_team_id: m.home.type === "seed" ? `t${m.home.value}` : null,
            away_team_id: m.away.type === "seed" ? `t${m.away.value}` : null,
        });
    }

    for (const m of all) {
        for (const side of ["home", "away"] as const) {
            const slot = m[side];
            if (slot.type !== "match") continue;
            const source = brackets.get(slot.code)!;
            if (slot.result === "winner") {
                source.next_bracket_id = m.code;
                source.winner_position = side;
            } else {
                source.loser_next_bracket_id = m.code;
                source.loser_position = side;
            }
        }
    }

    return {brackets: [...brackets.values()], matches};
}

export function graphOf(key: keyof typeof templates): PickGraph {
    const {brackets, matches} = fromTemplate(templates[key]);
    return buildPickGraph(brackets, matches);
}

export function fillAll(graph: PickGraph, choose: (id: string, home: string, away: string) => string, start: Picks = {}): Picks {
    const picks: Record<string, string> = {...start};
    for (const id of graph.order) {
        if (id in picks) continue;
        const slots = resolveSlots(graph, picks).get(id)!;
        if (slots.home && slots.away) picks[id] = choose(id, slots.home, slots.away);
    }
    return picks;
}
