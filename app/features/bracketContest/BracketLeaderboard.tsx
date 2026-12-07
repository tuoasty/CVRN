"use client";

import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {useAccount} from "@/app/components/account/AccountMenu";
import {useMyBracketContest} from "@/app/hooks/useBracketContest";
import {BracketContestBoard} from "./BracketContestBoard";

export function BracketLeaderboard() {
    const {season, region} = useSeasonContext();
    const account = useAccount();
    const {entry} = useMyBracketContest(season.id, !!account);

    return (
        <div className="page-wide space-y-6 py-6">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket leaderboard</h1>
                <p className="mt-1 text-[13px] text-muted-foreground">{season.name} · {region.name}</p>
            </div>
            <BracketContestBoard
                seasonId={season.id}
                ownEntryId={entry?.status === "published" ? entry.id : null}
                entryBaseHref={`/${region.code.toLowerCase()}/${season.slug}/bracket`}
            />
        </div>
    );
}
