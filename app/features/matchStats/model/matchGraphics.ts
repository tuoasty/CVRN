import type {MatchDetail} from "@/server/domains/match";
import type {MediaPost} from "@/server/domains/media";
import {isResultOpen} from "@/shared/volleyball/matchResult";

export function pickMatchGraphics(detail: Pick<MatchDetail, "match" | "mediaPosts">): {top: MediaPost | null; lower: MediaPost | null} {
    const pickems = detail.mediaPosts.find(p => p.type === "gfx" && p.image_url) ?? null;
    const results = isResultOpen(detail.match)
        ? detail.mediaPosts.find(p => p.type === "results" && p.image_url) ?? null
        : null;
    if (pickems) return {top: pickems, lower: results};
    return {top: results, lower: null};
}

export const VIDEO_RATIO = 16 / 9;
export const RESULTS_MAX_SHARE = 1.185;

export function resultsShare(ratio: number): number {
    return Math.min(ratio, RESULTS_MAX_SHARE);
}
