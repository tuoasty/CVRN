import {Skeleton} from "@/app/components/ui/skeleton";
import {BoardSkeleton} from "@/app/features/bracketContest/BracketContestBoard";

export default function Loading() {
    return (
        <div className="page-wide space-y-6 py-6" aria-busy="true">
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket leaderboard</h1>
                <Skeleton className="mt-1 h-5 w-40" />
            </div>
            <BoardSkeleton />
        </div>
    );
}
