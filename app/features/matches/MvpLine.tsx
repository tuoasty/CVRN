import Link from "next/link";
import {cn} from "@/lib/utils";
import {PlayerAvatar} from "@/app/(public)/home/sections/TeamMark";

export type MvpLineData = {name: string; href: string | null; avatarUrl: string | null};

export function MvpLine({mvp, className}: {mvp: MvpLineData; className?: string}) {
    const nameClass = "min-w-0 truncate text-sm font-semibold";
    return (
        <div className={cn("mt-2 flex min-w-0 items-center justify-center gap-2", className)}>
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">MVP</span>
            <PlayerAvatar src={mvp.avatarUrl} size={22} />
            {mvp.href ? (
                <Link href={mvp.href} className={cn(nameClass, "hover:underline")}>{mvp.name}</Link>
            ) : (
                <span className={nameClass}>{mvp.name}</span>
            )}
        </div>
    );
}
