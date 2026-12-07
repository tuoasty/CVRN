import {BracketPicker} from "@/app/features/bracketContest/BracketPicker";
import {loadBracketPage} from "./loadBracketPage";

type PageProps = {
    params: Promise<{ region: string; season: string }>;
};

export default async function Page({ params }: PageProps) {
    const { region, season } = await params;
    return <BracketPicker {...await loadBracketPage(region, season)} />;
}
