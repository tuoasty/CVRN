"use client";

import {useSeasonContext} from "@/app/(public)/[region]/[season]/context";
import {Button} from "@/app/components/ui/button";
import {toast} from "@/app/utils/toast";
import {clientLogger} from "@/app/utils/clientLogger";

export function ShareBracketButton({entryId}: {entryId: string}) {
    const {season, region} = useSeasonContext();

    const copyLink = async () => {
        const url = `${window.location.origin}/${region.code.toLowerCase()}/${season.slug}/bracket/${entryId}`;
        try {
            await navigator.clipboard.writeText(url);
            toast.success("Link copied");
        } catch (error) {
            clientLogger.error("ShareBracketButton", "Copy bracket link failed", {url, error});
            toast.error("Could not copy the link");
        }
    };

    return (
        <Button variant="outline" className="h-11 md:h-9" onClick={() => void copyLink()}>
            Share link
        </Button>
    );
}
