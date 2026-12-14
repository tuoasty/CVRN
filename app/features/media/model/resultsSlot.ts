import type {MatchMvp, MatchResultTeam} from "@/server/domains/match";
import type {MediaPost} from "@/server/domains/media";
import {isResultOpen} from "@/shared/volleyball/matchResult";

export type ResultsSlotState = {disabled: boolean; isSet: boolean; title: string};

export function resultsSlotState(input: {
    match: {status: string | null; is_forfeit: boolean | null};
    mvp: MatchMvp | null;
    post: MediaPost | null;
}): ResultsSlotState {
    const {match, mvp, post} = input;
    if (!isResultOpen(match)) {
        if (post) {
            const why = match.is_forfeit === true ? "match forfeited" : "match not completed";
            return {disabled: false, isSet: false, title: `Results graphic attached, ${why}`};
        }
        const title = match.is_forfeit === true ? "A forfeited match has no results" : "Results open once the match is completed";
        return {disabled: true, isSet: false, title};
    }
    if (mvp) return {disabled: false, isSet: true, title: post ? `MVP: ${mvp.name}` : `MVP: ${mvp.name}, no graphic`};
    if (post) return {disabled: false, isSet: false, title: "Results graphic attached, no MVP"};
    return {disabled: false, isSet: false, title: "Add results"};
}

export type PickerPlayer = {id: string; name: string; avatarUrl: string | null};
export type PickerGroup = {label: string; players: PickerPlayer[]};

export function resultPickerGroups(teams: MatchResultTeam[], mvp: MatchMvp | null): PickerGroup[] {
    const groups: PickerGroup[] = teams
        .filter(t => t.players.length > 0)
        .map(t => ({
            label: t.name,
            players: t.players.map(p => ({
                id: p.player_id,
                name: p.display_name || p.username || "Unknown",
                avatarUrl: p.avatar_url,
            })),
        }));
    const onRoster = mvp !== null && teams.some(t => t.players.some(p => p.player_id === mvp.playerId));
    if (mvp && !onRoster) {
        groups.unshift({label: "Saved MVP", players: [{id: mvp.playerId, name: mvp.name, avatarUrl: mvp.avatarUrl}]});
    }
    return groups;
}
