import type {ReactNode} from "react";
import Image from "next/image";
import {cn} from "@/lib/utils";
import {DefaultTeamLogo} from "@/app/components/ui/DefaultTeamLogo";
import {Skeleton} from "@/app/components/ui/skeleton";
import {getLogoClassName} from "@/app/lib/logoClass";
import type {TeamWithRegion} from "@/server/domains/team";

export type ShareLine = {key: string; name: ReactNode; count: number; share: string};
export type ShareTableData = {key: string; label: string; identifier: ReactNode; lines: ShareLine[]};

const MIN_ROWS = 4;
const GRID = "grid grid-cols-1 gap-6 lg:grid-cols-2";
const FRAME = "grid grid-cols-[7rem_minmax(0,1fr)] border border-border sm:grid-cols-[11rem_minmax(0,1fr)]";
const IDENTIFIER = "flex min-w-0 flex-col items-center justify-center gap-2 border-r border-border p-2 text-center";
const TABLE = "w-full table-fixed border-collapse self-start text-sm";
const ROW = "h-9 border-b border-border last:border-b-0";
const NAME = "px-3";
const SHARE = "w-20 border-l border-border px-3 text-right";

export function formatShare(count: number, percent: number): string {
    return percent === 0 && count > 0 ? "<1%" : `${percent}%`;
}

function TeamLogo({team, size, className}: {team: TeamWithRegion | undefined; size: number; className: string}) {
    return (
        <span className={cn("relative shrink-0", className)}>
            {team?.logo_url ? (
                <Image src={team.logo_url} alt="" fill sizes={`${size}px`} className={getLogoClassName(team.logo_bg_removed)} />
            ) : (
                <DefaultTeamLogo sizes={`${size}px`} />
            )}
        </span>
    );
}

export function TeamOption({team}: {team: TeamWithRegion | undefined}) {
    return (
        <span className="flex min-w-0 items-center gap-2">
            <TeamLogo team={team} size={20} className="size-5" />
            <span className="truncate" title={team?.name}>{team?.name ?? "Unknown team"}</span>
        </span>
    );
}

export function TeamIdentifier({team}: {team: TeamWithRegion | undefined}) {
    return (
        <>
            <TeamLogo team={team} size={72} className="size-[72px]" />
            <h2 className="line-clamp-2 max-w-full break-words text-base font-semibold leading-tight text-foreground">
                {team?.name ?? "Unknown team"}
            </h2>
        </>
    );
}

export function PlacementIdentifier({label}: {label: string}) {
    return <h2 className="text-2xl font-semibold tracking-tight text-foreground">{label}</h2>;
}

function ShareTable({data, rows}: {data: ShareTableData; rows: number}) {
    const top = Math.max(0, ...data.lines.map((line) => line.count));
    const blanks = rows - Math.max(1, data.lines.length);
    return (
        <section className={FRAME}>
            <div className={IDENTIFIER}>{data.identifier}</div>
            <table aria-label={data.label} className={TABLE}>
                <tbody>
                    {data.lines.length === 0 && (
                        <tr className={ROW}>
                            <td className={cn(NAME, "text-muted-foreground")}>No picks.</td>
                            <td className={SHARE} />
                        </tr>
                    )}
                    {data.lines.map((line) => (
                        <tr key={line.key} className={cn(ROW, line.count === top ? "font-semibold text-foreground" : "text-muted-foreground")}>
                            <td className={NAME}>{line.name}</td>
                            <td className={cn(SHARE, "font-mono tabular-nums")}>{line.share}</td>
                        </tr>
                    ))}
                    {Array.from({length: blanks}, (_, i) => (
                        <tr key={`blank-${i}`} aria-hidden className={ROW}>
                            <td className={NAME} />
                            <td className={SHARE} />
                        </tr>
                    ))}
                </tbody>
            </table>
        </section>
    );
}

export function ShareGrid({tables}: {tables: ShareTableData[]}) {
    const picked = tables.map((table) => ({...table, lines: table.lines.filter((line) => line.count > 0)}));
    return (
        <div className={GRID}>
            {picked.map((table, i) => {
                const neighbour = picked[i % 2 === 0 ? i + 1 : i - 1];
                const rows = Math.max(MIN_ROWS, table.lines.length, neighbour?.lines.length ?? 0);
                return <ShareTable key={table.key} data={table} rows={rows} />;
            })}
        </div>
    );
}

export function ShareGridSkeleton({tables, team}: {tables: number; team: boolean}) {
    return (
        <div aria-busy="true" className={GRID}>
            {Array.from({length: tables}, (_, table) => (
                <div key={table} className={FRAME}>
                    <div className={IDENTIFIER}>
                        {team && <Skeleton className="size-[72px]" />}
                        <Skeleton className={team ? "h-4 w-24" : "h-7 w-20"} />
                    </div>
                    <table className={TABLE}>
                        <tbody>
                            {Array.from({length: MIN_ROWS}, (_, row) => (
                                <tr key={row} className={ROW}>
                                    <td className={NAME}><Skeleton className="h-4 w-3/4" /></td>
                                    <td className={SHARE}><Skeleton className="ml-auto h-4 w-8" /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ))}
        </div>
    );
}
