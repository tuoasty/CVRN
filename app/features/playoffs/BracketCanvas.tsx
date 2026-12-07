"use client";

import React, {useMemo, useEffect, useRef, useCallback, useState, type ReactNode} from "react";
import type {PlayoffBracket} from "@/shared/types/db";
import {Button} from "@/app/components/ui/button";
import {cn} from "@/lib/utils";

export type RoundType =
    | "play_in"
    | "round_of_32"
    | "round_of_16"
    | "quarterfinal"
    | "semifinal"
    | "winners_final"
    | "final"
    | "grand_final"
    | "bracket_reset"
    | "third_place"
    | "losers_round_1"
    | "losers_round_2"
    | "losers_round_3"
    | "losers_quarterfinal"
    | "losers_semifinal"
    | "losers_final";

export type RoundData<T> = {
    type: RoundType;
    label: string;
    brackets: T[];
};

export const ROUND_LABELS: Record<RoundType, string> = {
    play_in: "Play-In Round",
    round_of_32: "Round of 32",
    round_of_16: "Round of 16",
    quarterfinal: "Quarterfinals",
    semifinal: "Semifinals",
    winners_final: "Winners Final",
    final: "Grand Finals",
    grand_final: "Grand Final",
    bracket_reset: "Bracket Reset",
    third_place: "3rd Place Match",
    losers_round_1: "Losers Round 1",
    losers_round_2: "Losers Round 2",
    losers_round_3: "Losers Round 3",
    losers_quarterfinal: "Losers Quarterfinal",
    losers_semifinal: "Losers Semifinal",
    losers_final: "Losers Final",
};

export const UPPER_ROUND_ORDER: RoundType[] = [
    "play_in",
    "round_of_32",
    "round_of_16",
    "quarterfinal",
    "semifinal",
    "winners_final",
    "final",
    "grand_final",
    "bracket_reset",
];

export const LOWER_ROUND_ORDER: RoundType[] = [
    "losers_round_1",
    "losers_round_2",
    "losers_round_3",
    "losers_quarterfinal",
    "losers_semifinal",
    "losers_final",
];

export function groupBracketRounds<T extends PlayoffBracket>(brackets: readonly T[]) {
    const thirdPlace = brackets.find((b) => b.round === "third_place");

    const roundsMap = new Map<RoundType, T[]>();
    brackets.forEach((bracket) => {
        if (bracket.round === "third_place") return;
        const round = bracket.round as RoundType;
        if (!roundsMap.has(round)) {
            roundsMap.set(round, []);
        }
        roundsMap.get(round)!.push(bracket);
    });

    const orderRounds = (order: RoundType[]): RoundData<T>[] =>
        order.map((roundType) => {
            const roundBrackets = roundsMap.get(roundType);
            if (!roundBrackets || roundBrackets.length === 0) return null;
            return {
                type: roundType,
                label: ROUND_LABELS[roundType],
                brackets: [...roundBrackets].sort(
                    (a, b) => (a.display_order ?? 999) - (b.display_order ?? 999)
                ),
            };
        }).filter((r): r is RoundData<T> => r !== null);

    return {
        upperRounds: orderRounds(UPPER_ROUND_ORDER),
        lowerRounds: orderRounds(LOWER_ROUND_ORDER),
        thirdPlaceMatch: thirdPlace || null,
    };
}

const STATUS_LINE_HEIGHT = 22;
const FRAME_HEIGHT = 94;
const MATCH_HEIGHT = STATUS_LINE_HEIGHT + FRAME_HEIGHT;
const FRAME_CENTER = STATUS_LINE_HEIGHT + FRAME_HEIGHT / 2;
const MATCH_WIDTH = 300;
const ROUND_GAP = 72;
const VERTICAL_SPACING_BASE = 20;
const HEADER_OFFSET = 44;
const BOTTOM_PADDING = 80;
const CANVAS_MARGIN = 24;
const BAND_GAP = 120;

const NO_FEEDER_EXTRA_GAP = 56;

type ConnectorLine = {
    x1: number; y1: number; x2: number; y2: number;
    x3: number; y3: number; x4: number; y4: number;
    isSettled: boolean;
};

function computeBandLayout<T extends PlayoffBracket>(rounds: RoundData<T>[], yOffset: number, isSettled: (bracket: T) => boolean, matchHeight: number) {
    const positions = new Map<string, { x: number; y: number }>();
    const lines: ConnectorLine[] = [];
    if (rounds.length === 0) return { positions, lines, maxBottom: yOffset };

    const BASE_PITCH = matchHeight + VERTICAL_SPACING_BASE;

    const baseRoundIndex =
        rounds[0]?.type === "play_in" && rounds.length > 1 ? 1 : 0;

    rounds.forEach((round, roundIndex) => {
        const x = roundIndex * (MATCH_WIDTH + ROUND_GAP);

        if (roundIndex === baseRoundIndex) {
            round.brackets.forEach((bracket, i) => {
                positions.set(bracket.id, { x, y: yOffset + HEADER_OFFSET + i * BASE_PITCH });
            });
        } else if (roundIndex > baseRoundIndex) {
            const previousRound = rounds[roundIndex - 1];
            round.brackets.forEach((bracket, i) => {
                const feedingBrackets = previousRound.brackets.filter(
                    b => b.next_bracket_id === bracket.id
                );
                if (feedingBrackets.length > 0) {
                    const avgY = feedingBrackets.reduce(
                        (sum, fb) => sum + (positions.get(fb.id)?.y ?? 0), 0
                    ) / feedingBrackets.length;
                    positions.set(bracket.id, { x, y: avgY });
                } else {

                    const prevSibling = i > 0 ? positions.get(round.brackets[i - 1].id) : undefined;
                    const y = prevSibling ? prevSibling.y + BASE_PITCH + NO_FEEDER_EXTRA_GAP : yOffset + HEADER_OFFSET;
                    positions.set(bracket.id, { x, y });
                }
            });
        } else {

            const nextRound = rounds[roundIndex + 1];
            round.brackets.forEach((bracket, i) => {
                const targetIndex = nextRound
                    ? nextRound.brackets.findIndex(nb => nb.id === bracket.next_bracket_id)
                    : -1;
                const y = targetIndex >= 0
                    ? yOffset + HEADER_OFFSET + targetIndex * BASE_PITCH
                    : yOffset + HEADER_OFFSET + i * BASE_PITCH * 2;
                positions.set(bracket.id, { x, y });
            });
        }
    });

    rounds.forEach((round, roundIndex) => {
        if (roundIndex === rounds.length - 1) return;
        const nextRound = rounds[roundIndex + 1];
        if (!nextRound) return;

        round.brackets.forEach((bracket) => {
            if (!bracket.next_bracket_id) return;
            const nextBracket = nextRound.brackets.find(
                (nb) => nb.id === bracket.next_bracket_id
            );
            if (!nextBracket) return;

            const startPos = positions.get(bracket.id);
            const endPos = positions.get(nextBracket.id);
            if (!startPos || !endPos) return;

            const startX = startPos.x + MATCH_WIDTH;
            const startY = startPos.y + FRAME_CENTER;
            const endX = endPos.x;
            const endY = endPos.y + FRAME_CENTER;
            const midX = startX + ROUND_GAP / 2;

            lines.push({
                x1: startX, y1: startY,
                x2: midX, y2: startY,
                x3: midX, y3: endY,
                x4: endX, y4: endY,
                isSettled: isSettled(bracket),
            });
        });
    });

    let maxBottom = yOffset;
    positions.forEach((pos) => {
        const bottom = pos.y + matchHeight;
        if (bottom > maxBottom) maxBottom = bottom;
    });

    return { positions, lines, maxBottom };
}

type BracketCanvasProps<T extends PlayoffBracket> = {
    brackets: T[];
    renderMatch: (bracket: T) => ReactNode;
    isSettled: (bracket: T) => boolean;
    footerHeight?: number;
};

export function BracketCanvas<T extends PlayoffBracket>({brackets, renderMatch, isSettled, footerHeight = 0}: BracketCanvasProps<T>) {
    const matchHeight = MATCH_HEIGHT + footerHeight;
    const containerRef = useRef<HTMLDivElement>(null);

    const {upperRounds, lowerRounds, thirdPlaceMatch} = useMemo(() => groupBracketRounds(brackets), [brackets]);

    const {matchPositions, connectorLines, thirdPlacePosition, lowerBandTop} = useMemo(() => {
        const upper = computeBandLayout(upperRounds, 0, isSettled, matchHeight);

        const bandTop = lowerRounds.length > 0 ? upper.maxBottom + BAND_GAP : 0;
        const lower = lowerRounds.length > 0
            ? computeBandLayout(lowerRounds, bandTop, isSettled, matchHeight)
            : {positions: new Map<string, {x: number; y: number}>(), lines: [] as ConnectorLine[], maxBottom: bandTop};

        const positions = new Map<string, {x: number; y: number}>([...upper.positions, ...lower.positions]);
        const lines = [...upper.lines, ...lower.lines];

        let thirdPlacePos = null;
        if (thirdPlaceMatch) {
            const semifinalRound = upperRounds.find(r => r.type === "semifinal");
            const finalRound = upperRounds.find(r => r.type === "final");

            if (semifinalRound && finalRound && finalRound.brackets.length > 0) {
                const finalBracket = finalRound.brackets[0];
                const finalPos = positions.get(finalBracket.id);

                if (finalPos && semifinalRound.brackets.length >= 2) {
                    const lowerSemifinalBracket = semifinalRound.brackets[1];
                    const lowerSemifinalPos = positions.get(lowerSemifinalBracket.id);

                    if (lowerSemifinalPos) {
                        thirdPlacePos = {
                            x: finalPos.x,
                            y: lowerSemifinalPos.y + matchHeight + 80,
                        };
                    }
                }
            }
        }

        return {
            matchPositions: positions,
            connectorLines: lines,
            thirdPlacePosition: thirdPlacePos,
            lowerBandTop: lowerRounds.length > 0 ? bandTop : null,
        };
    }, [upperRounds, lowerRounds, thirdPlaceMatch, isSettled, matchHeight]);

    const {totalHeight, totalWidth} = useMemo(() => {
        if (upperRounds.length === 0 && lowerRounds.length === 0) return {totalHeight: 0, totalWidth: 0};

        let maxY = 0;
        matchPositions.forEach((pos) => {
            const bottomY = pos.y + matchHeight;
            if (bottomY > maxY) maxY = bottomY;
        });

        if (thirdPlacePosition) {
            const thirdPlaceBottom = thirdPlacePosition.y + matchHeight;
            if (thirdPlaceBottom > maxY) maxY = thirdPlaceBottom;
        }

        const height = maxY + BOTTOM_PADDING;
        const columns = Math.max(upperRounds.length, lowerRounds.length);
        const width = columns * (MATCH_WIDTH + ROUND_GAP);

        return {totalHeight: height, totalWidth: width};
    }, [upperRounds, lowerRounds, matchPositions, thirdPlacePosition, matchHeight]);

    const [isFullscreen, setIsFullscreen] = useState(false);

    const toggleFullscreen = useCallback(() => {
        if (typeof document === "undefined") return;
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            containerRef.current?.requestFullscreen();
        }
    }, []);

    useEffect(() => {
        const onChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener("fullscreenchange", onChange);
        return () => document.removeEventListener("fullscreenchange", onChange);
    }, []);

    useEffect(() => {
        if (!isFullscreen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && document.fullscreenElement) document.exitFullscreen();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isFullscreen]);

    const scrollRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const dragOrigin = useRef({x: 0, scrollLeft: 0});
    const didDrag = useRef(false);

    const handleDragStart = useCallback((e: React.MouseEvent) => {
        const el = scrollRef.current;
        if (!el || e.button !== 0) return;
        setIsDragging(true);
        didDrag.current = false;
        dragOrigin.current = {x: e.pageX, scrollLeft: el.scrollLeft};
    }, []);

    useEffect(() => {
        if (!isDragging) return;
        const onMove = (e: MouseEvent) => {
            const el = scrollRef.current;
            if (!el) return;
            const dx = e.pageX - dragOrigin.current.x;
            if (Math.abs(dx) > 4) didDrag.current = true;
            el.scrollLeft = dragOrigin.current.scrollLeft - dx;
        };
        const onUp = () => setIsDragging(false);
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
        return () => {
            window.removeEventListener("mousemove", onMove);
            window.removeEventListener("mouseup", onUp);
        };
    }, [isDragging]);

    const handleClickCapture = useCallback((e: React.MouseEvent) => {
        if (didDrag.current) {
            e.preventDefault();
            e.stopPropagation();
            didDrag.current = false;
        }
    }, []);

    const renderRoundColumn = (round: RoundData<T>, roundIndex: number, bandTop: number) => (
        <div key={round.type}>
            <div
                className="absolute"
                style={{
                    left: roundIndex * (MATCH_WIDTH + ROUND_GAP),
                    top: bandTop,
                    width: MATCH_WIDTH,
                }}
            >
                <h3 className="text-sm font-semibold text-foreground">
                    {round.label}
                </h3>
            </div>

            {round.brackets.map((bracket) => {
                const pos = matchPositions.get(bracket.id);
                if (!pos) return null;

                return (
                    <div
                        key={bracket.id}
                        className="absolute z-10"
                        style={{
                            left: pos.x,
                            top: pos.y,
                            width: MATCH_WIDTH,
                        }}
                    >
                        {renderMatch(bracket)}
                    </div>
                );
            })}
        </div>
    );

    if (upperRounds.length === 0 && lowerRounds.length === 0 && !thirdPlaceMatch) {
        return (
            <div className="grid min-h-[320px] place-items-center">
                <p className="text-sm text-muted-foreground">No bracket data found.</p>
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className={cn(
                "relative flex flex-col",
                isFullscreen && "h-screen bg-background p-4"
            )}
        >
            <div className="flex justify-end pb-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleFullscreen}
                    className="h-8 rounded-[2px] px-3 text-xs font-medium"
                >
                    {isFullscreen ? "Exit full screen" : "Full screen"}
                </Button>
            </div>

            <div
                ref={scrollRef}
                onMouseDown={handleDragStart}
                onClickCapture={handleClickCapture}
                className={cn(
                    "overflow-x-auto",
                    isFullscreen ? "min-h-0 flex-1 overflow-y-auto" : "overflow-y-hidden",
                    isDragging ? "cursor-grabbing select-none" : "cursor-grab"
                )}
                style={isFullscreen ? undefined : {height: totalHeight + CANVAS_MARGIN * 2}}
            >
                    <div className="relative" style={{width: totalWidth + CANVAS_MARGIN * 2, height: totalHeight + CANVAS_MARGIN * 2}}>
                      <div className="absolute" style={{left: CANVAS_MARGIN, top: CANVAS_MARGIN, width: totalWidth, height: totalHeight}}>
                        <svg
                            className="absolute top-0 left-0 pointer-events-none"
                            style={{width: totalWidth, height: totalHeight}}
                            width={totalWidth}
                            height={totalHeight}
                        >
                            {connectorLines.map((line, index) => (
                                <polyline
                                    key={index}
                                    points={`${line.x1},${line.y1} ${line.x2},${line.y2} ${line.x3},${line.y3} ${line.x4},${line.y4}`}
                                    fill="none"
                                    stroke="hsl(var(--muted-foreground))"
                                    strokeWidth={1.5}
                                    strokeOpacity={0.6}
                                    strokeDasharray={line.isSettled ? undefined : "4,4"}
                                />
                            ))}
                        </svg>

                        {upperRounds.map((round, roundIndex) => renderRoundColumn(round, roundIndex, 0))}

                        {lowerBandTop != null && (
                            <div
                                className="absolute border-t border-dashed border-border"
                                style={{left: 0, top: lowerBandTop - BAND_GAP / 2, width: totalWidth}}
                            />
                        )}

                        {lowerBandTop != null &&
                            lowerRounds.map((round, roundIndex) => renderRoundColumn(round, roundIndex, lowerBandTop))}

                        {thirdPlaceMatch && thirdPlacePosition && (
                            <div
                                className="absolute z-10"
                                style={{
                                    left: thirdPlacePosition.x,
                                    top: thirdPlacePosition.y,
                                    width: MATCH_WIDTH,
                                }}
                            >
                                <h3 className="mb-5 text-sm font-semibold text-foreground">
                                    {ROUND_LABELS.third_place}
                                </h3>
                                {renderMatch(thirdPlaceMatch)}
                            </div>
                        )}
                      </div>
                    </div>
                </div>
        </div>
    );
}
