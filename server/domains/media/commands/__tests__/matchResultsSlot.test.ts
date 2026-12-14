import {beforeEach, describe, expect, it, vi} from "vitest";
import {Err, Ok} from "@/shared/types/result";
import type {DBClient} from "@/shared/types/db";
import {createMediaPost} from "../createMediaPost";
import {assignMediaToMatch} from "../assignMediaToMatch";
import {togglePinMediaPost} from "../togglePinMediaPost";
import type {CreateMediaInput, MediaPost} from "../../types";

const mocks = vi.hoisted(() => ({
    insertMediaPost: vi.fn(),
    findAllMediaPosts: vi.fn(),
    findMediaPostById: vi.fn(),
    updateMediaPostMatch: vi.fn(),
    updateMediaPostPin: vi.fn(),
    countPinnedByTypes: vi.fn(),
    uploadFile: vi.fn(),
    deleteFile: vi.fn(),
    findMatchById: vi.fn(),
    findMatchMvp: vi.fn(),
}));

vi.mock("@/server/db/mediaPost.repo", () => ({
    insertMediaPost: mocks.insertMediaPost,
    findAllMediaPosts: mocks.findAllMediaPosts,
    findMediaPostById: mocks.findMediaPostById,
    updateMediaPostMatch: mocks.updateMediaPostMatch,
    updateMediaPostPin: mocks.updateMediaPostPin,
    countPinnedByTypes: mocks.countPinnedByTypes,
    findRoundMediaPost: vi.fn(),
    findChampionGfxBySeasonId: vi.fn(),
}));

vi.mock("@/server/storage/storage.service", () => ({
    uploadFile: mocks.uploadFile,
    deleteFile: mocks.deleteFile,
}));

vi.mock("@/server/storage/imageDimensions", () => ({
    readImageDimensions: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/server/db/matches.repo", () => ({
    findMatchById: mocks.findMatchById,
}));

vi.mock("@/server/db/matchMvps.repo", () => ({
    findMatchMvp: mocks.findMatchMvp,
}));

const supabase = {} as DBClient;
const MATCH_ID = "22222222-2222-4222-8222-222222222222";
const POST_ID = "33333333-3333-4333-8333-333333333333";

function input(overrides: Partial<CreateMediaInput> = {}): CreateMediaInput {
    return {
        type: "results",
        title: "Team A vs Team B",
        imageFile: new File(["x"], "results.png", {type: "image/png"}),
        matchId: MATCH_ID,
        userId: "user",
        ...overrides,
    };
}

function resultsPost(overrides: Partial<MediaPost> = {}): MediaPost {
    return {
        id: POST_ID,
        type: "results",
        title: "Results",
        description: null,
        image_url: "https://cdn.test/results.png",
        image_width: null,
        image_height: null,
        video_url: null,
        author_id: null,
        match_id: null,
        team_id: null,
        player_id: null,
        season_id: null,
        round_key: null,
        article_id: null,
        published_at: "2026-12-01T00:00:00Z",
        is_pinned: false,
        pinned_at: null,
        created_by: "user",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: null,
        ...overrides,
    };
}

const completedMatch = {
    id: MATCH_ID,
    status: "completed",
    is_forfeit: false,
    home_team_id: "h",
    away_team_id: "a",
};

beforeEach(() => {
    vi.clearAllMocks();
    mocks.findAllMediaPosts.mockResolvedValue(Ok([]));
    mocks.uploadFile.mockResolvedValue(Ok({url: "https://cdn.test/results.png"}));
    mocks.deleteFile.mockResolvedValue(Ok(undefined));
    mocks.insertMediaPost.mockImplementation(async (_client: DBClient, row: unknown) => Ok(row as MediaPost));
    mocks.findMediaPostById.mockResolvedValue(Ok(resultsPost()));
    mocks.updateMediaPostMatch.mockImplementation(async (_c: DBClient, id: string, matchId: string | null) =>
        Ok(resultsPost({id, match_id: matchId})));
    mocks.updateMediaPostPin.mockImplementation(async (_c: DBClient, id: string, pin: boolean) =>
        Ok(resultsPost({id, is_pinned: pin})));
    mocks.findMatchById.mockResolvedValue(Ok(completedMatch));
    mocks.findMatchMvp.mockResolvedValue(Ok({matchId: MATCH_ID, playerId: "p1", teamId: "h", name: "Player A", username: "a", avatarUrl: null}));
});

describe("createMediaPost results", () => {
    it("createMediaPost refuses results without a match", async () => {
        const result = await createMediaPost(supabase, input({matchId: null}));
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.uploadFile).not.toHaveBeenCalled();
    });

    it("createMediaPost refuses results without an image", async () => {
        const result = await createMediaPost(supabase, input({imageFile: null}));
        expect(result).toMatchObject({ok: false, error: {code: "VALIDATION_ERROR"}});
        expect(mocks.insertMediaPost).not.toHaveBeenCalled();
    });

    it("createMediaPost refuses a second results graphic before uploading", async () => {
        mocks.findAllMediaPosts.mockResolvedValue(Ok([resultsPost({id: "other", match_id: MATCH_ID})]));
        const result = await createMediaPost(supabase, input());
        expect(result).toMatchObject({
            ok: false,
            error: {code: "MEDIA_MATCH_SLOT_TAKEN", message: "This match already has a Results graphic attached. Remove it first."},
        });
        expect(mocks.uploadFile).not.toHaveBeenCalled();
    });

    it("createMediaPost maps the unique index violation", async () => {
        mocks.insertMediaPost.mockResolvedValue(Err({
            message: 'duplicate key value violates unique constraint "media_posts_one_match_results"',
            code: "DB_ERROR",
        }));
        const result = await createMediaPost(supabase, input());
        expect(result).toMatchObject({ok: false, error: {code: "MEDIA_MATCH_SLOT_TAKEN"}});
        expect(mocks.deleteFile).toHaveBeenCalledOnce();
    });
});

describe("assignMediaToMatch results", () => {
    it("assignMediaToMatch refuses results on a match without an MVP", async () => {
        mocks.findMatchMvp.mockResolvedValue(Ok(null));
        const result = await assignMediaToMatch(supabase, {postId: POST_ID, matchId: MATCH_ID});
        expect(result).toMatchObject({
            ok: false,
            error: {code: "VALIDATION_ERROR", message: "Pick the match MVP before attaching a Results graphic."},
        });
        expect(mocks.updateMediaPostMatch).not.toHaveBeenCalled();
    });

    it("assignMediaToMatch refuses results on a pending match", async () => {
        mocks.findMatchById.mockResolvedValue(Ok({...completedMatch, status: "pending"}));
        const result = await assignMediaToMatch(supabase, {postId: POST_ID, matchId: MATCH_ID});
        expect(result).toMatchObject({
            ok: false,
            error: {code: "VALIDATION_ERROR", message: "Results can be added once the match is completed."},
        });
        expect(mocks.updateMediaPostMatch).not.toHaveBeenCalled();
    });

    it("assignMediaToMatch attaches results when the MVP is set", async () => {
        const result = await assignMediaToMatch(supabase, {postId: POST_ID, matchId: MATCH_ID});
        expect(result.ok).toBe(true);
        expect(mocks.updateMediaPostMatch).toHaveBeenCalledWith(supabase, POST_ID, MATCH_ID);
    });

    it("assignMediaToMatch unlinks results on a pending match", async () => {
        mocks.findMediaPostById.mockResolvedValue(Ok(resultsPost({match_id: MATCH_ID})));
        mocks.findMatchById.mockResolvedValue(Ok({...completedMatch, status: "pending"}));
        const result = await assignMediaToMatch(supabase, {postId: POST_ID, matchId: null});
        expect(result.ok).toBe(true);
        expect(mocks.findMatchById).not.toHaveBeenCalled();
        expect(mocks.updateMediaPostMatch).toHaveBeenCalledWith(supabase, POST_ID, null);
    });
});

describe("togglePinMediaPost results", () => {
    it("togglePinMediaPost refuses to pin results", async () => {
        const result = await togglePinMediaPost(supabase, POST_ID, true, "results");
        expect(result).toMatchObject({
            ok: false,
            error: {code: "VALIDATION_ERROR", message: "Results graphics cannot be pinned."},
        });
        expect(mocks.updateMediaPostPin).not.toHaveBeenCalled();

        const unpin = await togglePinMediaPost(supabase, POST_ID, false, "results");
        expect(unpin.ok).toBe(true);
        expect(mocks.updateMediaPostPin).toHaveBeenCalledWith(supabase, POST_ID, false);
    });
});
