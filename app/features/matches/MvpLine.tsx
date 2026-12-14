import Link from "next/link";
import {cn} from "@/lib/utils";
import {PlayerAvatar} from "@/app/(public)/home/sections/TeamMark";

export type MvpLineData = {name: string; href: string | null; avatarUrl: string | null};

export function MvpLine({mvp, className}: {mvp: MvpLineData; className?: string}) {
    const nameClass = "min-w-0 truncate text-lg font-bold leading-tight";
    return (
        <div className={cn("mt-3 flex min-w-0 items-center justify-center gap-2.5", className)}>
            <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">MVP</span>
            <PlayerAvatar src={mvp.avatarUrl} size={28} />
            {mvp.href ? (
                <Link href={mvp.href} className={cn(nameClass, "hover:underline")}>{mvp.name}</Link>
            ) : (
                <span className={nameClass}>{mvp.name}</span>
            )}
        </div>
    );
}
