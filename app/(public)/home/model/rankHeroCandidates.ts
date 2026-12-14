import type {MatchWithDetails} from "@/server/domains/match";
import type {MediaPost} from "@/server/domains/media";
import {isResultOpen} from "@/shared/volleyball/matchResult";
import {isRegionToday} from "./phase";
import type {SeasonPhase} from "./types";

export type HeroCandidate =
    | { kind: "match"; post: MediaPost; match: MatchWithDetails }
    | { kind: "potw" | "totw"; post: MediaPost }
    | { kind: "champion"; post: MediaPost | null };

const MAX_HERO = 24;

function time(iso: string | null): number {
    return iso ? new Date(iso).getTime() : Number.NaN;
}

function byPublishedDesc(a: HeroCandidate, b: HeroCandidate): number {
    return (b.post?.published_at ?? "").localeCompare(a.post?.published_at ?? "");
}

function weeklyAwards(posts: MediaPost[], seasonId: string): HeroCandidate[] {
    return posts
        .filter(p => (p.type === "totw" || (p.type === "potw" && !!p.player_id)) && p.image_url && p.season_id === seasonId)
        .map(p => ({kind: p.type as "potw" | "totw", post: p}));
}

function hasBothTeams(m: MatchWithDetails): boolean {
    return !!m.match.home_team_id && !!m.match.away_team_id;
}

type GraphicFor = (m: MatchWithDetails) => MediaPost | undefined;

function withGfx(matches: MatchWithDetails[], graphicFor: GraphicFor): { match: MatchWithDetails; post: MediaPost }[] {
    return matches.flatMap(match => {
        const post = graphicFor(match);
        return post && hasBothTeams(match) ? [{match, post}] : [];
    });
}

export function rankHeroCandidates(input: {
    phase: SeasonPhase;
    now: Date;
    timeZone: string;
    seasonId: string;
    upcoming: MatchWithDetails[];
    completed: MatchWithDetails[];
    posts: MediaPost[];
    championTeamId: string | null;
}): HeroCandidate[] {
    const now = input.now.getTime();
    const gfxByMatch = new Map<string, MediaPost>();
    const resultsByMatch = new Map<string, MediaPost>();
    for (const post of input.posts) {
        if (!post.image_url || !post.match_id) continue;
        if (post.type === "gfx") gfxByMatch.set(post.match_id, post);
        else if (post.type === "results") resultsByMatch.set(post.match_id, post);
    }
    const pickemsFor: GraphicFor = m => gfxByMatch.get(m.match.id);
    const shownFor: GraphicFor = m => gfxByMatch.get(m.match.id) ?? (isResultOpen(m.match) ? resultsByMatch.get(m.match.id) : undefined);

    if (input.phase === "completed") {
        const out: HeroCandidate[] = [];
        const champion = input.posts.find(p => p.type === "champion" && p.image_url && p.season_id === input.seasonId) ?? null;
        if (champion || input.championTeamId) out.push({kind: "champion", post: champion});
        const rest: HeroCandidate[] = [
            ...withGfx(input.completed.filter(m => m.match.match_type === "playoffs"), shownFor)
                .map(c => ({kind: "match" as const, match: c.match, post: c.post})),
            ...weeklyAwards(input.posts, input.seasonId),
        ].sort(byPublishedDesc);
        return [...out, ...rest].slice(0, MAX_HERO);
    }

    const upcoming = withGfx(input.upcoming, pickemsFor)
        .filter(c => !Number.isNaN(time(c.match.match.scheduled_at)))
        .sort((a, b) => time(a.match.match.scheduled_at) - time(b.match.match.scheduled_at));
    const today = upcoming.filter(c => isRegionToday(c.match.match.scheduled_at, input.timeZone, input.now));
    const soon = upcoming.filter(c => {
        const t = time(c.match.match.scheduled_at);
        return !today.includes(c) && t > now;
    });

    const pool: HeroCandidate[] = [
        ...weeklyAwards(input.posts, input.seasonId),
        ...withGfx(input.completed, shownFor)
            .filter(c => time(c.match.match.scheduled_at) <= now)
            .map(c => ({kind: "match" as const, match: c.match, post: c.post})),
    ].sort(byPublishedDesc);

    return [
        ...today.map(c => ({kind: "match" as const, match: c.match, post: c.post})),
        ...soon.map(c => ({kind: "match" as const, match: c.match, post: c.post})),
        ...pool,
    ].slice(0, MAX_HERO);
}
