"use client";

import {useMemo, useRef, useState, type ReactNode} from "react";
import {ChevronLeft, ChevronRight} from "lucide-react";
import type {PlayoffBracket} from "@/shared/types/db";
import {InlineSwitch} from "@/app/components/filters/InlineSwitch";
import {groupBracketRounds, type RoundType} from "@/app/features/playoffs/BracketCanvas";

type Side = "upper" | "lower";

const STICKY_OFFSET = 61;

const SHORT_LABELS: Record<RoundType, string> = {
    play_in: "Play-In",
    round_of_32: "Round of 32",
    round_of_16: "Round of 16",
    quarterfinal: "Quarterfinals",
    semifinal: "Semifinals",
    winners_final: "Winners Final",
    final: "Final",
    grand_final: "Grand Final",
    bracket_reset: "Bracket Reset",
    third_place: "3rd Place",
    losers_round_1: "LB Round 1",
    losers_round_2: "LB Round 2",
    losers_round_3: "LB Round 3",
    losers_quarterfinal: "LB Quarters",
    losers_semifinal: "LB Semis",
    losers_final: "LB Final",
};

type Step<T> = {key: string; label: string; brackets: T[]};

type Props<T extends PlayoffBracket> = {
    brackets: T[];
    renderMatch: (bracket: T) => ReactNode;
    isSettled: (bracket: T) => boolean;
    showProgress?: boolean;
};

export function PickRounds<T extends PlayoffBracket>({brackets, renderMatch, isSettled, showProgress = true}: Props<T>) {
    const steps = useMemo(() => {
        const {upperRounds, lowerRounds, thirdPlaceMatch} = groupBracketRounds(brackets);
        const upper: Step<T>[] = upperRounds.map((r) => ({key: r.type, label: SHORT_LABELS[r.type], brackets: r.brackets}));
        if (thirdPlaceMatch) upper.push({key: "third_place", label: SHORT_LABELS.third_place, brackets: [thirdPlaceMatch]});
        const lower: Step<T>[] = lowerRounds.map((r) => ({key: r.type, label: SHORT_LABELS[r.type], brackets: r.brackets}));
        return {upper, lower};
    }, [brackets]);

    const [side, setSide] = useState<Side>("upper");
    const [index, setIndex] = useState<Record<Side, number>>({upper: 0, lower: 0});

    const hasLower = steps.lower.length > 0;
    const activeSide: Side = hasLower ? side : "upper";
    const list = steps[activeSide];
    const current = Math.min(index[activeSide], Math.max(list.length - 1, 0));
    const step = list[current];

    const rootRef = useRef<HTMLDivElement>(null);

    const backToTop = () => {
        const root = rootRef.current;
        if (!root) return;
        const top = root.getBoundingClientRect().top + window.scrollY - STICKY_OFFSET;
        if (window.scrollY > top) window.scrollTo({top});
    };

    const go = (next: number) => {
        setIndex((prev) => ({...prev, [activeSide]: next}));
        backToTop();
    };

    const changeSide = (next: Side) => {
        setSide(next);
        backToTop();
    };

    if (!step) return null;

    const picked = step.brackets.filter(isSettled).length;

    return (
        <div ref={rootRef}>
            <div className="sticky top-[61px] z-30 -mx-2 flex min-h-[57px] items-center justify-between gap-x-2 border-b border-border bg-background px-2 py-1.5">
                {hasLower ? (
                    <InlineSwitch
                        label="Bracket side"
                        className="-ml-2"
                        options={[
                            {value: "upper", label: "Upper"},
                            {value: "lower", label: "Lower"},
                        ]}
                        value={activeSide}
                        onChange={changeSide}
                    />
                ) : (
                    <span />
                )}
                <div className="flex items-center">
                    <button
                        type="button"
                        aria-label="Previous round"
                        disabled={current === 0}
                        onClick={() => go(current - 1)}
                        className="flex h-11 w-11 items-center justify-center text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground disabled:text-muted-foreground/30"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="min-w-[88px] whitespace-nowrap text-center text-sm font-semibold" aria-live="polite">
                        {step.label}
                    </span>
                    <button
                        type="button"
                        aria-label="Next round"
                        disabled={current >= list.length - 1}
                        onClick={() => go(current + 1)}
                        className="flex h-11 w-11 items-center justify-center text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground disabled:text-muted-foreground/30"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
                Round {current + 1} of {list.length}
                {showProgress && (
                    <>
                        {" · "}
                        <span className="font-mono tabular-nums text-foreground">{picked}/{step.brackets.length}</span> picked
                    </>
                )}
            </p>
            <div className="mt-4 space-y-6">
                {step.brackets.map((bracket) => (
                    <div key={bracket.id}>{renderMatch(bracket)}</div>
                ))}
            </div>
        </div>
    );
}
