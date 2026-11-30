import {describe, expect, it} from "vitest";
import {staffAccountFilter} from "../staffAccountFilter";

describe("staffAccountFilter", () => {
    it("matches the owner, any mapped role, or any blocked user", () => {
        expect(staffAccountFilter({ownerDiscordId: "o1", roleIds: ["r1", "r2"], userIds: ["u1", "u2"]}))
            .toBe("discord_user_id.eq.o1,role_ids.ov.{r1,r2},user_id.in.(u1,u2)");
    });

    it("matches only the owner when nothing is mapped or blocked", () => {
        expect(staffAccountFilter({ownerDiscordId: "o1", roleIds: [], userIds: []})).toBe("discord_user_id.eq.o1");
    });
});
