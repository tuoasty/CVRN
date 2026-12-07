"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {getBracketContestStatus} from "@/shared/bracketContest/status";
import {formatContestTime, MAX_TIMEOUT_MS} from "./formatContestTime";

export function BracketContestLine({closesAt, bracketHref}: {closesAt: string; bracketHref: string}) {
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        const first = setTimeout(() => setNow(Date.now()), 0);
        const ms = Date.parse(closesAt) - Date.now();
        const flip = ms > 0 && ms <= MAX_TIMEOUT_MS ? setTimeout(() => setNow(Date.now()), ms + 50) : undefined;
        return () => {
            clearTimeout(first);
            if (flip) clearTimeout(flip);
        };
    }, [closesAt]);

    const closeMs = Date.parse(closesAt);
    const status = now === null ? null : getBracketContestStatus({playoff_started: true, bracket_contest_closes_at: closesAt}, now);

    return (
        <p className="mt-2 min-h-5 text-sm text-muted-foreground">
            {status === "open" && (
                <>
                    {`Bracket contest closes ${formatContestTime(closeMs)} · `}
                    <Link
                        href={bracketHref}
                        className="font-medium text-foreground underline underline-offset-4 transition-colors duration-150 hover:decoration-2"
                    >
                        Fill your bracket
                    </Link>
                </>
            )}
            {status === "closed" && (
                <>
                    {`Bracket contest closed ${formatContestTime(closeMs)} · `}
                    <Link
                        href={`${bracketHref}/leaderboard`}
                        className="font-medium text-foreground underline underline-offset-4 transition-colors duration-150 hover:decoration-2"
                    >
                        View the leaderboard
                    </Link>
                </>
            )}
        </p>
    );
}
