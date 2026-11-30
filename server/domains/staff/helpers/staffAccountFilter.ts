export type StaffAccountFilterInput = {
    ownerDiscordId: string;
    roleIds: readonly string[];
    userIds: readonly string[];
};

export function staffAccountFilter({ownerDiscordId, roleIds, userIds}: StaffAccountFilterInput): string {
    const clauses = [`discord_user_id.eq.${ownerDiscordId}`];
    if (roleIds.length > 0) clauses.push(`role_ids.ov.{${roleIds.join(",")}}`);
    if (userIds.length > 0) clauses.push(`user_id.in.(${userIds.join(",")})`);
    return clauses.join(",");
}
