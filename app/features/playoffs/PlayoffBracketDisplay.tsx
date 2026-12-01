"use client";

import React, {useMemo, useCallback} from "react";
import {PlayoffBracket, Match} from "@/shared/types/db";
import type {TeamWithRegion} from "@/server/domains/team";
import {MatchBracketCard} from "./MatchBracketCard";
import {PlayoffBracketLoading} from "./PlayoffBracketLoading";
import {BracketCanvas} from "./BracketCanvas";
import {buildPublicMatchHref, buildAdminMatchHref} from "@/app/utils/matchDetailHref";
import {getRegionTimezone} from "@/app/utils/timezoneOptions";
import { Incoming, IncomingSource } from "@/server/domains/playoff";
import {findChampion, pruneBracketReset, type BracketEntry} from "./model/bracketModel";

type PlayoffBracketDisplayProps = {
    brackets: PlayoffBracket[];
    incomingMap: Map<string, Incoming>;

    teams: TeamWithRegion[];

    matches: Match[];

    regionCode?: string;
    seasonSlug?: string;
    linkContext?: "public" | "admin";
    isSuperAdmin?: boolean;
    onReadvanceMatch?: (matchId: string) => void;
};

export function PlayoffBracketDisplay({
    brackets,
    incomingMap,
    teams,
    matches,
    regionCode,
    seasonSlug,
    linkContext = "public",
    isSuperAdmin = false,
    onReadvanceMatch,
}: PlayoffBracketDisplayProps) {
    const teamsMap = useMemo(() => {
        return new Map(teams.map((team) => [team.id, team]));
    }, [teams]);

    const matchesMap = useMemo(() => {
        return new Map(matches.map((match) => [match.id, match]));
    }, [matches]);

    function slotLabel(
        slot: IncomingSource | undefined
    ): string | undefined {
        if(!slot) return undefined
        const code = matchesMap.get(slot.source)?.match_code;
        if(!code) return undefined;
        return `${slot.type} of ${code}`
    }

    const {entries, champion} = useMemo(() => {
        const allEntries: BracketEntry[] = brackets
            .filter((b) => matchesMap.has(b.match_id))
            .map((b) => ({
                ...b,
                match: matchesMap.get(b.match_id)!,
            }));
        return {
            entries: linkContext === "public" ? pruneBracketReset(allEntries) : allEntries,
            champion: findChampion(allEntries),
        };
    }, [brackets, matchesMap, linkContext]);

    const timeZone = getRegionTimezone(regionCode ?? "");

    const buildHref = useCallback((match: Match, homeName?: string | null, awayName?: string | null): string | null => {
        if (linkContext === "admin") return buildAdminMatchHref(match.id);
        return buildPublicMatchHref({
            matchCode: match.match_code,
            homeTeamName: homeName,
            awayTeamName: awayName,
            regionCode,
            seasonSlug,
        });
    }, [linkContext, regionCode, seasonSlug]);

    const canReadvanceMatch = useCallback((match: Match): boolean =>
        linkContext === "admin"
        && isSuperAdmin
        && !!onReadvanceMatch
        && match.status === "completed"
        && !!match.home_team_id
        && !!match.away_team_id,
    [linkContext, isSuperAdmin, onReadvanceMatch]);

    const isSettled = useCallback((bracket: BracketEntry) => bracket.match.status === "completed", []);

    const renderMatch = (bracket: BracketEntry) => {
        const homeTeam = bracket.match.home_team_id
            ? teamsMap.get(bracket.match.home_team_id)
            : undefined;
        const awayTeam = bracket.match.away_team_id
            ? teamsMap.get(bracket.match.away_team_id)
            : undefined;

        return (
            <>
                <MatchBracketCard
                    bracket={bracket}
                    match={bracket.match}
                    homeTeam={homeTeam}
                    awayTeam={awayTeam}
                    homeSource={slotLabel(incomingMap.get(bracket.id)?.home)}
                    awaySource={slotLabel(incomingMap.get(bracket.id)?.away)}
                    regionCode={regionCode}
                    href={buildHref(bracket.match, homeTeam?.name, awayTeam?.name)}
                    canReadvance={canReadvanceMatch(bracket.match)}
                    onReadvance={onReadvanceMatch ? () => onReadvanceMatch(bracket.match.id) : undefined}
                    isChampion={bracket.id === champion?.bracketId}
                    timeZone={timeZone}
                />
                {bracket.round === "bracket_reset" && (
                    <div className="mt-1.5 text-center text-xs text-muted-foreground">
                        if necessary
                    </div>
                )}
            </>
        );
    };

    if (brackets.length === 0) {
        return <PlayoffBracketLoading />;
    }

    return <BracketCanvas brackets={entries} renderMatch={renderMatch} isSettled={isSettled} />;
}
