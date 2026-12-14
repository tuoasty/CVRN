import {describe, expect, it} from "vitest";
import type {MatchDetail} from "@/server/domains/match";
import type {MediaPost, MediaPostType} from "@/server/domains/media";
import {postRatio} from "@/app/(public)/home/model/ratio";
import {pickMatchGraphics, resultsShare, VIDEO_RATIO} from "../matchGraphics";

function post(id: string, type: MediaPostType, o: Partial<MediaPost> = {}): MediaPost {
    return {
        id,
        type,
        title: id,
        description: null,
        image_url: type === "video" ? null : `https://cdn.test/${id}.png`,
        image_width: null,
        image_height: null,
        video_url: type === "video" ? "https://youtu.be/abcdefghijk" : null,
        author_id: null,
        match_id: "m1",
        team_id: null,
        player_id: null,
        season_id: null,
        round_key: null,
        article_id: null,
        published_at: "2026-12-01T00:00:00Z",
        is_pinned: false,
        pinned_at: null,
        created_by: "u",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: null,
        ...o,
    };
}

const pickems = post("pickems", "gfx");
const results = post("results", "results");
const vod = post("vod", "video");

function detail(status: string, mediaPosts: MediaPost[]): Pick<MatchDetail, "match" | "mediaPosts"> {
    return {match: {status, is_forfeit: false} as MatchDetail["match"], mediaPosts};
}

describe("pickMatchGraphics", () => {
    it.each([
        ["completed with both", "completed", [pickems, results], "pickems", "results"],
        ["completed with Results only", "completed", [results], "results", null],
        ["completed with Pick'ems only", "completed", [pickems], "pickems", null],
        ["completed with a VOD only", "completed", [vod], null, null],
        ["pending with both", "pending", [pickems, results], "pickems", null],
        ["pending with Results only", "pending", [results], null, null],
        ["completed with a Results post that has no image", "completed", [post("results", "results", {image_url: null})], null, null],
    ] as const)("%s", (_name, status, posts, top, lower) => {
        const out = pickMatchGraphics(detail(status, [...posts]));
        expect(out.top?.id ?? null).toBe(top);
        expect(out.lower?.id ?? null).toBe(lower);
    });

    it("hides Results on a forfeit", () => {
        const out = pickMatchGraphics({match: {status: "completed", is_forfeit: true} as MatchDetail["match"], mediaPosts: [results]});
        expect(out).toEqual({top: null, lower: null});
    });
});

describe("resultsShare", () => {
    it("caps Results at 40 percent of the row", () => {
        const share = resultsShare(16 / 9);
        expect(share).toBe(1.185);
        expect(share / (share + VIDEO_RATIO)).toBeCloseTo(0.4, 2);
    });
    it("leaves portrait and square graphics at the video's height", () => {
        expect(resultsShare(0.8)).toBe(0.8);
        expect(resultsShare(1)).toBe(1);
    });
    it("treats a graphic with no stored size as landscape", () => {
        expect(resultsShare(postRatio({image_width: null, image_height: null}))).toBe(1.185);
    });
});
