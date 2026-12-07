import {Skeleton} from "@/app/components/ui/skeleton";
import {BoardSkeleton} from "@/app/features/bracketContest/BracketContestBoard";
import {MyBracketButton} from "@/app/features/bracketContest/MyBracketButton";

export default function Loading() {
    return (
        <div className="page-wide space-y-4 py-6" aria-busy="true">
            <div className="flex justify-end">
                <MyBracketButton />
            </div>
            <div>
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bracket leaderboard</h1>
                <Skeleton className="mt-1 h-5 w-40" />
            </div>
            <div className="flex h-11 items-center gap-6 border-b border-border">
                <Skeleton className="h-4 w-14" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
            </div>
            <BoardSkeleton />
        </div>
    );
}
