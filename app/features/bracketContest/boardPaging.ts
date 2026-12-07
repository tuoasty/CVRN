export const BOARD_PAGE_SIZE = 25;

export function parsePageParam(raw: string | null): number {
    const page = Number(raw);
    return Number.isInteger(page) && page >= 1 ? page : 1;
}

export function pageCount(rows: number): number {
    return Math.max(1, Math.ceil(rows / BOARD_PAGE_SIZE));
}

export function clampPage(page: number, rows: number): number {
    return Math.min(Math.max(1, page), pageCount(rows));
}

export function pageOfIndex(index: number): number {
    return Math.floor(index / BOARD_PAGE_SIZE) + 1;
}

export function pageWindow(page: number, rows: number): {start: number; end: number} {
    const start = (clampPage(page, rows) - 1) * BOARD_PAGE_SIZE;
    return {start, end: Math.min(start + BOARD_PAGE_SIZE, rows)};
}
