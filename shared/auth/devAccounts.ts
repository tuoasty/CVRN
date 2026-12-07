import { isLocalUrl } from "@/shared/utils/localDatabase";

export const DEV_ACCOUNTS = [
    { key: "owner", label: "Owner (super admin)", email: "owner@cvrn.test" },
    { key: "admin", label: "Admin", email: "admin@cvrn.test" },
    { key: "transaction", label: "Transaction", email: "transaction@cvrn.test" },
    { key: "graphics", label: "Graphics", email: "graphics@cvrn.test" },
    { key: "media", label: "Media", email: "media@cvrn.test" },
    { key: "articles", label: "Articles", email: "articles@cvrn.test" },
    { key: "information", label: "Information", email: "information@cvrn.test" },
    { key: "statistics", label: "Statistics", email: "statistics@cvrn.test" },
    { key: "specs", label: "Specs", email: "specs@cvrn.test" },
    { key: "player_cards", label: "Player cards", email: "player_cards@cvrn.test" },
    { key: "awards", label: "Awards", email: "awards@cvrn.test" },
    { key: "player", label: "Player (no group)", email: "player@cvrn.test" },
] as const;

export type DevAccountKey = (typeof DEV_ACCOUNTS)[number]["key"];

export const DEV_ACCOUNT_KEYS = DEV_ACCOUNTS.map((account) => account.key) as [DevAccountKey, ...DevAccountKey[]];

export function devSignInEnabled(nodeEnv: string | undefined, supabaseUrl: string | undefined): boolean {
    return nodeEnv === "development" && isLocalUrl(supabaseUrl);
}
