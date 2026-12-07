export function searchRows<T extends {displayName: string; username: string | null}>(rows: T[], query: string): T[] {
    const needle = query.trim().replace(/^@/, "").toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
        row.displayName.toLowerCase().includes(needle) || (row.username?.toLowerCase().includes(needle) ?? false),
    );
}
