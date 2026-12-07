import {Skeleton} from "@/app/components/ui/skeleton";
import {LeaderboardSkeleton} from "@/app/features/bracketContest/BracketContestBoard";
import {LeaderboardHeader} from "@/app/features/bracketContest/BracketLeaderboard";

export default function Loading() {
    return (
        <div className="page-wide space-y-7 py-6" aria-busy="true">
            <LeaderboardHeader>
                <Skeleton className="mt-1 h-5 w-64 max-w-full" />
            </LeaderboardHeader>
            <LeaderboardSkeleton />
        </div>
    );
}
