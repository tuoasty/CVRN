"use client";

import {cn} from "@/lib/utils";
import type {NodeGrade} from "@/shared/bracketContest/scoring";
import {RowBody, rowClass, type PickRow} from "./PickMatchCard";

export const GRADED_FOOTER_HEIGHT = 20;

type Props = {
    matchCode: string;
    rows: [PickRow, PickRow];
    grade: NodeGrade;
    teamName: (teamId: string | null) => string;
    own: boolean;
};

const BORDER: Record<NodeGrade["grade"], string> = {
    correct: "border-success",
    incorrect: "border-destructive",
    pending: "border-border",
};

export function gradeSubtitle(grade: NodeGrade, teamName: (teamId: string | null) => string): string {
    switch (grade.reason) {
        case "won":
            return "Correct";
        case "lost_to":
            return `${teamName(grade.winner)} won`;
        case "cant_reach":
            return `${teamName(grade.pick)} can't reach this`;
        case "not_played":
            return "Not played";
        case "no_reset_as_picked":
            return "No reset, as picked";
        case "no_reset_played":
            return "No reset played";
        case "reset_played":
            return "Reset played";
    }
}

export function GradedMatchCard({matchCode, rows, grade, teamName, own}: Props) {
    const subtitle = gradeSubtitle(grade, teamName);
    return (
        <div>
            <div className="mb-1.5 flex h-4 items-center text-xs leading-4">
                <span className="font-mono font-semibold text-foreground">{matchCode}</span>
            </div>
            <div className={cn("border", BORDER[grade.grade])}>
                {rows.map((row, i) => (
                    <div key={i} className={cn(rowClass, i === 1 && "border-t border-border/60")}>
                        <RowBody row={row} />
                        {row.state === "picked" && <span className="sr-only">{own ? "Your pick" : "Picked"}</span>}
                    </div>
                ))}
            </div>
            <p
                title={subtitle}
                className={cn("mt-1 truncate text-xs leading-4", grade.grade === "pending" ? "text-muted-foreground" : "text-foreground")}
            >
                {subtitle}
            </p>
        </div>
    );
}
