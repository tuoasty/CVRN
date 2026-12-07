"use client";

import Link from "next/link";
import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {Button} from "@/app/components/ui/button";

export function LeaderboardButton() {
    const {season, region} = useSeasonContext();
    return (
        <Button asChild variant="outline" className="h-11 md:h-9">
            <Link href={`/${region.code.toLowerCase()}/${season.slug}/bracket/leaderboard`}>Leaderboard</Link>
        </Button>
    );
}
