"use client";

import {useSearchParams} from "next/navigation";
import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {useAccount} from "@/app/components/account/AccountMenu";
import {ViewTabs, viewPanelId, viewTabId} from "@/app/components/filters/ViewTabs";
import {useMyBracketContest} from "@/app/hooks/useBracketContest";
import type {TeamWithRegion} from "@/server/domains/team";
import {BoardSummary, BracketContestBoard, type BoardView} from "./BracketContestBoard";
import {MyBracketButton} from "./MyBracketButton";

const ID_BASE = "bracket-leaderboard";

const TABS: {value: BoardView; label: string}[] = [
    {value: "points", label: "Points"},
    {value: "placement", label: "By Placement"},
    {value: "team", label: "By Team"},
];

function showView(view: BoardView) {
    const params = new URLSearchParams(window.location.search);
    if (view === "points") params.delete("view");
    else params.set("view", view);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
}

export function BracketLeaderboard({teams}: {teams: TeamWithRegion[]}) {
    const {season, region} = useSeasonContext();
    const account = useAccount();
    const {entry} = useMyBracketContest(season.id, !!account);
    const param = useSearchParams().get("view");
    const view = TABS.find((tab) => tab.value === param)?.value ?? "points";

    return (
        <div className="page-wide space-y-4 py-6">
            <div className="flex justify-end">
                <MyBracketButton />
            </div>
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket leaderboard</h1>
                <p className="mt-1 text-[13px] text-muted-foreground">{season.name} · {region.name}</p>
            </div>
            <ViewTabs
                label="Leaderboard view"
                idBase={ID_BASE}
                tabs={TABS}
                value={view}
                onChange={showView}
                toolsClassName="sm:pb-3"
            >
                <BoardSummary seasonId={season.id} />
            </ViewTabs>
            <div id={viewPanelId(ID_BASE)} role="tabpanel" aria-labelledby={viewTabId(ID_BASE, view)}>
                <BracketContestBoard
                    seasonId={season.id}
                    view={view}
                    teams={teams}
                    ownEntryId={entry?.status === "published" ? entry.id : null}
                    entryBaseHref={`/${region.code.toLowerCase()}/${season.slug}/bracket`}
                />
            </div>
        </div>
    );
}
