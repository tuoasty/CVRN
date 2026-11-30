import {describe, expect, it} from "vitest";
import {toDiscordHandle} from "../discordHandle";

describe("toDiscordHandle", () => {
    it("drops the #0 that migrated accounts carry", () => {
        expect(toDiscordHandle("kevin#0")).toBe("kevin");
    });

    it("keeps a real legacy discriminator", () => {
        expect(toDiscordHandle("kevin#1234")).toBe("kevin#1234");
    });

    it("leaves a plain handle and null alone", () => {
        expect(toDiscordHandle("kevin")).toBe("kevin");
        expect(toDiscordHandle(null)).toBeNull();
    });
});
