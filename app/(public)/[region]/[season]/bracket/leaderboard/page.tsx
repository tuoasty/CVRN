import {Suspense} from "react";
import {BracketLeaderboard} from "@/app/features/bracketContest/BracketLeaderboard";
import {loadBracketPage} from "../loadBracketPage";
import Loading from "./loading";

type PageProps = {
    params: Promise<{ region: string; season: string }>;
};

export default async function Page({ params }: PageProps) {
    const { region, season } = await params;
    const {teams} = await loadBracketPage(region, season);
    return (
        <Suspense fallback={<Loading />}>
            <BracketLeaderboard teams={teams} />
        </Suspense>
    );
}
