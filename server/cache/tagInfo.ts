import {CACHE_TAGS, type CacheTag} from "./tags";

export type CacheTagInfo = {
    label: string;
    description: string;
    readCount: number;
    affects: string;
};

export const CACHE_TAG_INFO: Record<CacheTag, CacheTagInfo> = {
    [CACHE_TAGS.playerCards]: {
        label: "Player Cards",
        description: "Generated and uploaded player cards shown publicly.",
        readCount: 3,
        affects: "Player detail",
    },
    [CACHE_TAGS.standings]: {
        label: "Standings",
        description: "Standings table ordering and totals.",
        readCount: 1,
        affects: "Standings page",
    },
    [CACHE_TAGS.matches]: {
        label: "Matches",
        description:
            "Match lists, schedules, match detail pages, box scores, standings and playoff rounds. Widest blast radius.",
        readCount: 26,
        affects: "Matches, match detail, standings, playoffs, home, bracket contest leaderboard and brackets",
    },
    [CACHE_TAGS.playoffs]: {
        label: "Playoffs",
        description: "Playoff bracket structure, rounds and advancement.",
        readCount: 9,
        affects: "Playoffs page, matches playoff tab, bracket contest leaderboard and brackets",
    },
    [CACHE_TAGS.teams]: {
        label: "Teams",
        description: "Team pages, logos, and rosters.",
        readCount: 23,
        affects: "Teams, team detail, matches, match detail, archive, home, records",
    },
    [CACHE_TAGS.players]: {
        label: "Players",
        description:
            "Player profiles, avatars, and rosters. Also backs the identity (names, avatars, team logos) joined onto both leaderboards.",
        readCount: 19,
        affects: "Players, player detail, teams, match detail, archive, leaderboards, records",
    },
    [CACHE_TAGS.seasons]: {
        label: "Seasons",
        description: "Season metadata, archive, and podium.",
        readCount: 9,
        affects: "Archive, season routing, podium, records",
    },
    [CACHE_TAGS.regions]: {
        label: "Regions",
        description: "Region list and region routing.",
        readCount: 2,
        affects: "Region routing, navbar selector",
    },
    [CACHE_TAGS.media]: {
        label: "Media",
        description: "Media posts, including the Pick'ems GFX, VOD, Results GFX and MVP attached to a match.",
        readCount: 7,
        affects: "Home, media page, match detail, team detail",
    },
    [CACHE_TAGS.articles]: {
        label: "Articles",
        description: "News articles and their cover posts.",
        readCount: 2,
        affects: "Media page articles tab, article detail, home",
    },
    [CACHE_TAGS.updateLogs]: {
        label: "Update Logs",
        description: "Published game update logs and the version list used for prev/next and the switcher.",
        readCount: 2,
        affects: "Updates pages",
    },
    [CACHE_TAGS.gameData]: {
        label: "Game Data",
        description: "Imported game datasets plus the public Information view built from them, wording terms and description settings. Regenerated on Publish and on every wording save in Game Data.",
        readCount: 2,
        affects: "Information pages",
    },
    [CACHE_TAGS.stats]: {
        label: "Stats",
        description:
            "Player box-score numbers behind both leaderboards and the records page. Held for 30 days and purged only by a stats sync, so this is the tag to press after uploading match sheets. Purging it also rebuilds the records table first.",
        readCount: 6,
        affects: "Season leaderboard, all-time leaderboard, records page, spec calibration",
    },
    [CACHE_TAGS.specs]: {
        label: "Specs",
        description:
            "The public spec list (names, stars, photos), the published spec-requirements snapshots and their regions, and the recent spec winners. Regenerated on spec edits, photo changes, winner awards and snapshot Publish.",
        readCount: 4,
        affects: "Spec requirements page",
    },
    [CACHE_TAGS.rawStats]: {
        label: "Raw Stats",
        description:
            "Raw (unpublished) per-player box-score totals and percentile ranks read directly off player_match_stats, independent of the Publish gate on the Stats tag. Ranks are strength-of-schedule adjusted, so match result changes regenerate it too. Held for 7 days.",
        readCount: 6,
        affects: "Home results and hero stat leaders, player detail API, stats summary API",
    },
    [CACHE_TAGS.boosters]: {
        label: "Boosters",
        description: "Roblox ids of current Discord server boosters, written by the hourly booster sync.",
        readCount: 1,
        affects: "Boosters API, player detail API",
    },
};

export const CACHE_TAG_ORDER: CacheTag[] = [
    CACHE_TAGS.stats,
    CACHE_TAGS.standings,
    CACHE_TAGS.matches,
    CACHE_TAGS.playoffs,
    CACHE_TAGS.teams,
    CACHE_TAGS.players,
    CACHE_TAGS.seasons,
    CACHE_TAGS.regions,
    CACHE_TAGS.media,
    CACHE_TAGS.articles,
    CACHE_TAGS.updateLogs,
    CACHE_TAGS.gameData,
    CACHE_TAGS.specs,
    CACHE_TAGS.rawStats,
    CACHE_TAGS.playerCards,
    CACHE_TAGS.boosters,
];
