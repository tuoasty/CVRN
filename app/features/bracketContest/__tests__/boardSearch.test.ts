import {describe, expect, it} from "vitest";
import {searchRows} from "../boardSearch";

const rows = [
    {displayName: "Kevin H", username: "tuoasty"},
    {displayName: "Dev owner", username: null},
];

describe("searchRows", () => {
    it("returns every row for a blank query or a bare @", () => {
        expect(searchRows(rows, "  ")).toBe(rows);
        expect(searchRows(rows, "@")).toBe(rows);
    });

    it("matches the display name or the handle, any case, with or without @", () => {
        expect(searchRows(rows, "KEVIN")).toEqual([rows[0]]);
        expect(searchRows(rows, " @Tuo ")).toEqual([rows[0]]);
        expect(searchRows(rows, "owner")).toEqual([rows[1]]);
    });

    it("returns nothing when no player matches", () => {
        expect(searchRows(rows, "zzz")).toEqual([]);
    });
});
