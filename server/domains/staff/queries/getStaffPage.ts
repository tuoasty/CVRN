import "server-only";
import {DBClient} from "@/shared/types/db";
import {Ok, Result} from "@/shared/types/result";
import {listGuildRoles} from "@/server/discord/client";
import {findStaffAccounts} from "@/server/db/userAccounts.repo";
import {findAllRoleGroups, findAllUserBlocks} from "@/server/db/roleGroups.repo";
import {OWNER_DISCORD_ID} from "@/shared/auth/owner";
import {buildStaffPage} from "../helpers/buildStaffPage";
import {staffAccountFilter} from "../helpers/staffAccountFilter";
import type {StaffPage} from "../types";

export async function getStaffPage(client: DBClient): Promise<Result<StaffPage>> {
    const [discordRoles, mappings, blocks] = await Promise.all([
        listGuildRoles(),
        findAllRoleGroups(client),
        findAllUserBlocks(client),
    ]);
    if (!discordRoles.ok) return discordRoles;
    if (!mappings.ok) return mappings;
    if (!blocks.ok) return blocks;

    const accounts = await findStaffAccounts(client, staffAccountFilter({
        ownerDiscordId: OWNER_DISCORD_ID,
        roleIds: [...new Set(mappings.value.map(m => m.role_id))],
        userIds: [...new Set(blocks.value.map(b => b.user_id))],
    }));
    if (!accounts.ok) return accounts;

    return Ok(buildStaffPage({
        discordRoles: discordRoles.value,
        mappings: mappings.value,
        accounts: accounts.value,
        blocks: blocks.value,
    }));
}
