import { notFound } from "next/navigation";
import { BracketPicker } from "@/app/features/bracketContest/BracketPicker";
import {
    getCachedRegionByCode,
    getCachedSeasonBySlugAndRegion,
    getCachedPlayoffBrackets,
    getCachedPlayoffMatches,
    getCachedTeamsWithRegionsIncludingInactive,
} from "@/server/cache/publicReads";
import { safeDecodeURIComponent } from "@/app/utils/decodeURI";

type PageProps = {
    params: Promise<{ region: string; season: string }>;
};

export default async function Page({ params }: PageProps) {
    const { region, season } = await params;

    const regionRecord = await getCachedRegionByCode(safeDecodeURIComponent(region).toLowerCase());
    if (!regionRecord) notFound();

    const seasonRecord = await getCachedSeasonBySlugAndRegion(
        safeDecodeURIComponent(season).toLowerCase(),
        regionRecord.id,
    );
    if (!seasonRecord) notFound();

    if (!seasonRecord.playoff_started) {
        return <BracketPicker brackets={[]} matches={[]} teams={[]} />;
    }

    const [brackets, matches, allTeams] = await Promise.all([
        getCachedPlayoffBrackets(seasonRecord.id),
        getCachedPlayoffMatches(seasonRecord.id),
        getCachedTeamsWithRegionsIncludingInactive(),
    ]);

    const entryTeamIds = new Set(
        matches.flatMap((m) => [m.home_team_id, m.away_team_id].filter((id): id is string => !!id)),
    );

    return (
        <BracketPicker
            brackets={brackets}
            matches={matches}
            teams={allTeams.filter((t) => entryTeamIds.has(t.id))}
        />
    );
}
