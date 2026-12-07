import {notFound} from "next/navigation";
import {z} from "zod";
import {GradedBracket} from "@/app/features/bracketContest/GradedBracket";
import {loadBracketPage} from "../loadBracketPage";

type PageProps = {
    params: Promise<{ region: string; season: string; entryId: string }>;
};

export default async function Page({ params }: PageProps) {
    const { region, season, entryId } = await params;
    if (!z.uuid().safeParse(entryId).success) notFound();
    return <GradedBracket entryId={entryId.toLowerCase()} {...await loadBracketPage(region, season)} />;
}
