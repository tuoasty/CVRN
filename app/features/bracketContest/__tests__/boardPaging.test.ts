import {describe, expect, it} from "vitest";
import {BOARD_PAGE_SIZE, clampPage, pageCount, pageOfIndex, pageWindow, parsePageParam} from "../boardPaging";

describe("parsePageParam", () => {
    it.each([
        [null, 1],
        ["", 1],
        ["abc", 1],
        ["0", 1],
        ["-2", 1],
        ["1.5", 1],
        ["3", 3],
        ["99", 99],
    ])("%s reads as page %i", (raw, page) => {
        expect(parsePageParam(raw)).toBe(page);
    });
});

describe("pageCount", () => {
    it("is at least one page, then one per 25 rows", () => {
        expect(BOARD_PAGE_SIZE).toBe(25);
        expect(pageCount(0)).toBe(1);
        expect(pageCount(25)).toBe(1);
        expect(pageCount(26)).toBe(2);
        expect(pageCount(148)).toBe(6);
    });
});

describe("clampPage", () => {
    it("keeps a page inside the board", () => {
        expect(clampPage(99, 148)).toBe(6);
        expect(clampPage(0, 148)).toBe(1);
        expect(clampPage(4, 148)).toBe(4);
        expect(clampPage(3, 0)).toBe(1);
    });
});

describe("pageOfIndex", () => {
    it("finds the page a row index sits on", () => {
        expect(pageOfIndex(0)).toBe(1);
        expect(pageOfIndex(24)).toBe(1);
        expect(pageOfIndex(25)).toBe(2);
        expect(pageOfIndex(56)).toBe(3);
    });
});

describe("pageWindow", () => {
    it("slices 25 rows, the last page short", () => {
        expect(pageWindow(1, 148)).toEqual({start: 0, end: 25});
        expect(pageWindow(6, 148)).toEqual({start: 125, end: 148});
        expect(pageWindow(99, 148)).toEqual({start: 125, end: 148});
        expect(pageWindow(1, 0)).toEqual({start: 0, end: 0});
    });
});
