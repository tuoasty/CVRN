"use client";

import {useState} from "react";
import type {PlayoffConfig} from "@/shared/types/db";
import {updateSeasonAction} from "@/app/actions/season.actions";
import {mutateAllSeasons} from "@/app/hooks/useSeasons";
import {toast} from "@/app/utils/toast";
import {errorCodeToUserMessage} from "@/app/lib/errorMessages";
import {clientLogger} from "@/app/utils/clientLogger";
import {cn} from "@/lib/utils";

type Props = {
    seasonId: string;
    selectedId: string | null;
    configs: PlayoffConfig[];
    isLoading: boolean;
    error: string | null;
    disabled?: boolean;
    onSelect?: () => void;
};

function describeConfig(config: PlayoffConfig): string {
    const parts = [`${config.qualified_teams} qualified`];
    if (config.playin_teams > 0) parts.push(`${config.playin_teams} play-in`);
    parts.push(config.elimination_type === "double" ? "double elimination" : "single elimination");
    return parts.join(" · ");
}

export function PlayoffConfigPicker({seasonId, selectedId, configs, isLoading, error, disabled, onSelect}: Props) {
    const [pendingId, setPendingId] = useState<string | null>(null);
    const shownId = pendingId ?? selectedId;

    const select = async (configId: string) => {
        if (configId === shownId) return;
        setPendingId(configId);
        const result = await updateSeasonAction({seasonId, playoffConfigId: configId});
        if (!result.ok) {
            clientLogger.error("PlayoffConfigPicker", "Save playoff config failed", {seasonId, configId, error: result.error});
            toast.error(errorCodeToUserMessage(result.error.code), result.error.message);
            setPendingId(null);
            return;
        }
        onSelect?.();
        await mutateAllSeasons();
        setPendingId(null);
    };

    return (
        <fieldset className="space-y-2" disabled={disabled || pendingId !== null}>
            <legend className="text-sm font-semibold">Playoff config</legend>
            {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading configs...</p>
            ) : error ? (
                <p className="text-sm text-destructive">Could not load playoff configs. Reload the page to try again.</p>
            ) : configs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No playoff configs exist yet.</p>
            ) : (
                <div className="max-h-60 overflow-y-auto rounded-sm border border-border" role="radiogroup" aria-label="Playoff config">
                    {configs.map((config) => {
                        const checked = config.id === shownId;
                        return (
                            <label
                                key={config.id}
                                className="flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors hover:bg-muted/30 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-foreground"
                            >
                                <input
                                    type="radio"
                                    name={`playoff-config-${seasonId}`}
                                    value={config.id}
                                    checked={checked}
                                    onChange={() => void select(config.id)}
                                    className="mt-1 accent-foreground focus-visible:outline-none"
                                />
                                <span className="min-w-0">
                                    <span className={cn("block text-sm", checked && "font-semibold")}>{config.name}</span>
                                    <span className="block text-xs text-muted-foreground">
                                        {describeConfig(config)}
                                        {config.template && <span className="font-mono"> · {config.template}</span>}
                                    </span>
                                </span>
                            </label>
                        );
                    })}
                </div>
            )}
            <p className="text-xs text-muted-foreground">Sets the bracket structure used when you generate.</p>
        </fieldset>
    );
}
