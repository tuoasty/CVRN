import {Suspense} from "react";
import {AdminBracketLeaderboard} from "@/app/features/bracketContest/AdminBracketLeaderboard";

export default function Page() {
    return (
        <Suspense>
            <AdminBracketLeaderboard />
        </Suspense>
    );
}
