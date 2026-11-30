import {describe, expect, it} from "vitest";
import {buildLoginHref, isLoginPath} from "../loginHref";

describe("buildLoginHref", () => {
    it("returns to the current page with its query", () => {
        expect(buildLoginHref("/as/s3/playoffs", "?tab=bracket")).toBe("/auth/login?returnUrl=%2Fas%2Fs3%2Fplayoffs%3Ftab%3Dbracket");
    });

    it("returns home from the root", () => {
        expect(buildLoginHref("/", "")).toBe("/auth/login?returnUrl=%2F");
    });
});

describe("isLoginPath", () => {
    it("matches only the login page", () => {
        expect(isLoginPath("/auth/login")).toBe(true);
        expect(isLoginPath("/auth/callback")).toBe(false);
        expect(isLoginPath("/")).toBe(false);
    });
});
