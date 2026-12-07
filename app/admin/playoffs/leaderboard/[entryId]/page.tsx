import {notFound} from "next/navigation";
import {z} from "zod";
import {AdminGradedBracket} from "@/app/features/bracketContest/AdminBracketLeaderboard";

type PageProps = {
    params: Promise<{ entryId: string }>;
};

export default async function Page({ params }: PageProps) {
    const { entryId } = await params;
    if (!z.uuid().safeParse(entryId).success) notFound();
    return <AdminGradedBracket entryId={entryId.toLowerCase()} />;
}
