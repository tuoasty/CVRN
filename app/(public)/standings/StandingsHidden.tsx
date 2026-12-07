import type {Region} from "@/shared/types/db";
import type {SeasonWithPlayoffConfig} from "@/server/domains/season";

export default function StandingsHidden({season, region}: {season: SeasonWithPlayoffConfig; region: Region}) {
    return (
        <div className="page-wide py-6">
            <h1 className="text-2xl font-semibold tracking-tight">Standings</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">{season.name} · {region.name}</p>
            <p className="mt-6 text-sm text-foreground">Standings are currently hidden.</p>
        </div>
    );
}
