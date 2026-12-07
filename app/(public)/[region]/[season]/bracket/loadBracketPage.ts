import {notFound} from "next/navigation";
import {
    getCachedPlayoffBrackets,
    getCachedPlayoffMatches,
    getCachedRegionByCode,
    getCachedSeasonBySlugAndRegion,
    getCachedTeamsWithRegionsIncludingInactive,
} from "@/server/cache/publicReads";
import {safeDecodeURIComponent} from "@/app/utils/decodeURI";

export async function loadBracketPage(region: string, season: string) {
    const regionRecord = await getCachedRegionByCode(safeDecodeURIComponent(region).toLowerCase());
    if (!regionRecord) notFound();

    const seasonRecord = await getCachedSeasonBySlugAndRegion(
        safeDecodeURIComponent(season).toLowerCase(),
        regionRecord.id,
    );
    if (!seasonRecord) notFound();

    if (!seasonRecord.playoff_started) return {brackets: [], matches: [], teams: []};

    const [brackets, matches, allTeams] = await Promise.all([
        getCachedPlayoffBrackets(seasonRecord.id),
        getCachedPlayoffMatches(seasonRecord.id),
        getCachedTeamsWithRegionsIncludingInactive(),
    ]);

    const entryTeamIds = new Set(
        matches.flatMap((m) => [m.home_team_id, m.away_team_id].filter((id): id is string => !!id)),
    );

    return {brackets, matches, teams: allTeams.filter((t) => entryTeamIds.has(t.id))};
}
