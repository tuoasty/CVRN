"use client";

import {useState} from "react";
import {mutate} from "swr";
import {updateSeasonAction} from "@/app/actions/season.actions";
import type {SeasonWithPlayoffConfig} from "@/server/domains/season";
import {toast} from "@/app/utils/toast";
import {clientLogger} from "@/app/utils/clientLogger";

export function StandingsHiddenToggle({season}: {season: SeasonWithPlayoffConfig}) {
    const [saving, setSaving] = useState(false);

    const handleChange = async (hidden: boolean) => {
        const apply = (seasons: SeasonWithPlayoffConfig[] = []) =>
            seasons.map(s => s.id === season.id ? {...s, standings_hidden: hidden} : s);
        setSaving(true);
        try {
            await mutate<SeasonWithPlayoffConfig[]>("seasons", async current => {
                const result = await updateSeasonAction({seasonId: season.id, standingsHidden: hidden});
                if (!result.ok) throw new Error(result.error.message);
                return apply(current);
            }, {optimisticData: current => apply(current), rollbackOnError: true, revalidate: false});
            toast.success(hidden ? "Public standings hidden" : "Public standings visible");
        } catch (error) {
            clientLogger.error("StandingsHiddenToggle", "Failed to update standings visibility", {seasonId: season.id, error});
            toast.error("Failed to update standings visibility");
        } finally {
            setSaving(false);
        }
    };

    return (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground">
            <input
                type="checkbox"
                checked={!!season.standings_hidden}
                disabled={saving}
                onChange={e => handleChange(e.target.checked)}
                className="h-4 w-4 accent-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
            />
            Hide public standings
        </label>
    );
}
