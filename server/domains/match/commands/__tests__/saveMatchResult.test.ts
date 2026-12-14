import {beforeEach, describe, expect, it, vi} from "vitest";
import {Err, Ok} from "@/shared/types/result";
import type {DBClient} from "@/shared/types/db";

const mocks = vi.hoisted(() => ({
    findMatchById: vi.fn(),
    findMatchMvp: vi.fn(),
    upsertMatchMvp: vi.fn(),
    findMediaPostById: vi.fn(),
    candidatesForMatch: vi.fn(),
    createMediaPost: vi.fn(),
    assignMediaToMatch: vi.fn(),
    assertMatchSlotFree: vi.fn(),
}));

vi.mock("@/server/db/matches.repo", () => ({findMatchById: mocks.findMatchById}));
vi.mock("@/server/db/matchMvps.repo", () => ({findMatchMvp: mocks.findMatchMvp, upsertMatchMvp: mocks.upsertMatchMvp}));
vi.mock("@/server/db/mediaPost.repo", () => ({findMediaPostById: mocks.findMediaPostById}));
vi.mock("../../queries/getMatchResultCandidates", () => ({candidatesForMatch: mocks.candidatesForMatch}));
vi.mock("@/server/domains/media", () => ({
    createMediaPost: mocks.createMediaPost,
    assignMediaToMatch: mocks.assignMediaToMatch,
    assertMatchSlotFree: mocks.assertMatchSlotFree,
}));
vi.mock("@/server/utils/logger", () => ({logger: {info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn()}}));

import {saveMatchResult} from "../saveMatchResult";

const db = {} as DBClient;
const MATCH_ID = "m1";

const baseMatch = {id: MATCH_ID, status: "completed", is_forfeit: false, home_team_id: "h", away_team_id: "a", home_sets_won: 3, away_sets_won: 1};

function player(id: string) {
    return {player_id: id, display_name: id, username: id, avatar_url: null, role: "player"};
}

function mvp(playerId: string, teamId: string) {
    return {matchId: MATCH_ID, playerId, teamId, name: playerId, username: playerId, avatarUrl: null};
}

function command(overrides: Record<string, unknown> = {}) {
    return {
        matchId: MATCH_ID,
        playerId: "p1",
        title: null,
        authorId: null,
        imageFile: null,
        postId: null,
        userId: "user",
        ...overrides,
    };
}

const image = () => new File(["x"], "results.png", {type: "image/png"});

beforeEach(() => {
    vi.clearAllMocks();
    mocks.findMatchById.mockResolvedValue(Ok(baseMatch));
    mocks.findMatchMvp.mockResolvedValue(Ok(null));
    mocks.candidatesForMatch.mockResolvedValue(Ok([
        {teamId: "h", name: "Home", players: [player("p1")]},
        {teamId: "a", name: "Away", players: [player("p2")]},
    ]));
    mocks.upsertMatchMvp.mockImplementation(async (_db: DBClient, p: {matchId: string; playerId: string; teamId: string}) =>
        Ok(mvp(p.playerId, p.teamId)));
    mocks.assertMatchSlotFree.mockResolvedValue(Ok(undefined));
    mocks.createMediaPost.mockResolvedValue(Ok({id: "post"}));
    mocks.assignMediaToMatch.mockResolvedValue(Ok({id: "post"}));
    mocks.findMediaPostById.mockResolvedValue(Ok({id: "post", type: "results"}));
});

describe("saveMatchResult", () => {
    it("saves the MVP with no graphic", async () => {
        const result = await saveMatchResult(db, command());
        expect(mocks.upsertMatchMvp).toHaveBeenCalledWith(db, {matchId: MATCH_ID, playerId: "p1", teamId: "h"});
        expect(mocks.createMediaPost).not.toHaveBeenCalled();
        expect(result).toMatchObject({ok: true, value: {post: null, graphicError: null}});
    });

    it("takes the team from the roster, not the client", async () => {
        await saveMatchResult(db, command({playerId: "p2"}));
        expect(mocks.upsertMatchMvp).toHaveBeenCalledWith(db, {matchId: MATCH_ID, playerId: "p2", teamId: "a"});
    });

    it("refuses a pending match", async () => {
        mocks.findMatchById.mockResolvedValue(Ok({...baseMatch, status: "pending"}));
        const result = await saveMatchResult(db, command());
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("refuses a forfeit", async () => {
        mocks.findMatchById.mockResolvedValue(Ok({...baseMatch, is_forfeit: true}));
        const result = await saveMatchResult(db, command());
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("refuses a player on neither roster", async () => {
        const result = await saveMatchResult(db, command({playerId: "p9"}));
        expect(result).toMatchObject({
            ok: false,
            error: {code: "VALIDATION_ERROR", message: "That player was not on either roster for this match."},
        });
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("accepts the MVP already saved even when off the roster", async () => {
        mocks.findMatchMvp.mockResolvedValue(Ok(mvp("p9", "h")));
        const result = await saveMatchResult(db, command({playerId: "p9"}));
        expect(result.ok).toBe(true);
        expect(mocks.upsertMatchMvp).toHaveBeenCalledWith(db, {matchId: MATCH_ID, playerId: "p9", teamId: "h"});
    });

    it("refuses that exception when the saved MVP's team left the match", async () => {
        mocks.findMatchMvp.mockResolvedValue(Ok(mvp("p9", "x")));
        const result = await saveMatchResult(db, command({playerId: "p9"}));
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("checks the slot before changing the MVP", async () => {
        mocks.assertMatchSlotFree.mockResolvedValue(Err({message: "taken", code: "MEDIA_MATCH_SLOT_TAKEN"}));
        const result = await saveMatchResult(db, command({imageFile: image(), title: "Results"}));
        expect(result).toMatchObject({ok: false, error: {code: "MEDIA_MATCH_SLOT_TAKEN"}});
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("refuses an image without a title", async () => {
        const result = await saveMatchResult(db, command({imageFile: image(), title: null}));
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("refuses an existing post that is not a results post", async () => {
        mocks.findMediaPostById.mockResolvedValue(Ok({id: "post", type: "gfx"}));
        const result = await saveMatchResult(db, command({postId: "post"}));
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.upsertMatchMvp).not.toHaveBeenCalled();
    });

    it("creates the graphic after the MVP", async () => {
        const file = image();
        const result = await saveMatchResult(db, command({imageFile: file, title: "Results"}));
        expect(result.ok).toBe(true);
        expect(mocks.createMediaPost).toHaveBeenCalledWith(db, expect.objectContaining({
            type: "results", matchId: MATCH_ID, title: "Results", imageFile: file,
        }));
        expect(mocks.upsertMatchMvp.mock.invocationCallOrder[0]).toBeLessThan(mocks.createMediaPost.mock.invocationCallOrder[0]);
    });

    it("attaches an existing post after the MVP", async () => {
        const result = await saveMatchResult(db, command({postId: "post"}));
        expect(result.ok).toBe(true);
        expect(mocks.assignMediaToMatch).toHaveBeenCalledWith(db, {postId: "post", matchId: MATCH_ID});
        expect(mocks.upsertMatchMvp.mock.invocationCallOrder[0]).toBeLessThan(mocks.assignMediaToMatch.mock.invocationCallOrder[0]);
    });

    it("keeps the MVP when the graphic fails", async () => {
        mocks.createMediaPost.mockResolvedValue(Err({message: "Failed to upload image", code: "INTEGRATION_ERROR"}));
        const result = await saveMatchResult(db, command({imageFile: image(), title: "Results"}));
        expect(mocks.upsertMatchMvp).toHaveBeenCalled();
        expect(result).toMatchObject({ok: true, value: {post: null, graphicError: "Failed to upload image"}});
    });
});
