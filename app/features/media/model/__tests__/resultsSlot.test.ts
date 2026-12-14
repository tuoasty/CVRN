import {describe, expect, it} from "vitest";
import type {MatchMvp, MatchResultTeam} from "@/server/domains/match";
import type {MediaPost} from "@/server/domains/media";
import {resultPickerGroups, resultsSlotState} from "../resultsSlot";

const mvp: MatchMvp = {matchId: "m1", playerId: "p9", teamId: "h", name: "Player A", username: "a", avatarUrl: null};
const post = {id: "post", type: "results", title: "Results"} as MediaPost;

const pending = {status: "pending", is_forfeit: false};
const forfeit = {status: "completed", is_forfeit: true};
const completed = {status: "completed", is_forfeit: false};

describe("resultsSlotState", () => {
    it.each([
        ["pending, nothing", pending, null, null, true, false, "Results open once the match is completed"],
        ["forfeit, nothing", forfeit, null, null, true, false, "A forfeited match has no results"],
        ["pending, graphic", pending, null, post, false, false, "Results graphic attached, match not completed"],
        ["completed, nothing", completed, null, null, false, false, "Add results"],
        ["completed, MVP", completed, mvp, null, false, true, "MVP: Player A, no graphic"],
        ["completed, both", completed, mvp, post, false, true, "MVP: Player A"],
        ["completed, graphic", completed, null, post, false, false, "Results graphic attached, no MVP"],
    ] as const)("%s", (_name, match, m, p, disabled, isSet, title) => {
        expect(resultsSlotState({match, mvp: m, post: p})).toEqual({disabled, isSet, title});
    });
});

function rosterPlayer(id: string, name: string) {
    return {player_id: id, display_name: name, username: id, avatar_url: null, role: "player" as const};
}

const winners: MatchResultTeam = {teamId: "a", name: "Winners", players: [rosterPlayer("p1", "One")]};
const losers: MatchResultTeam = {teamId: "h", name: "Losers", players: [rosterPlayer("p2", "Two")]};

describe("resultPickerGroups", () => {
    it("keeps team order with the team name as label", () => {
        expect(resultPickerGroups([winners, losers], null)).toEqual([
            {label: "Winners", players: [{id: "p1", name: "One", avatarUrl: null}]},
            {label: "Losers", players: [{id: "p2", name: "Two", avatarUrl: null}]},
        ]);
    });

    it("drops a team with no players", () => {
        expect(resultPickerGroups([winners, {...losers, players: []}], null).map(g => g.label)).toEqual(["Winners"]);
    });

    it("adds a Saved MVP group first when the MVP is in neither roster", () => {
        const groups = resultPickerGroups([winners, losers], mvp);
        expect(groups[0]).toEqual({label: "Saved MVP", players: [{id: "p9", name: "Player A", avatarUrl: null}]});
        expect(groups).toHaveLength(3);
    });

    it("adds no extra group when the MVP is on a roster", () => {
        expect(resultPickerGroups([winners, losers], {...mvp, playerId: "p2"})).toHaveLength(2);
    });

    it("returns nothing for two empty rosters and no MVP", () => {
        expect(resultPickerGroups([{...winners, players: []}, {...losers, players: []}], null)).toEqual([]);
    });
});
