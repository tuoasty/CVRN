import { z } from "zod";
import { DEV_ACCOUNT_KEYS } from "@/shared/auth/devAccounts";

export const devSignInSchema = z.object({
    key: z.enum(DEV_ACCOUNT_KEYS),
    returnUrl: z.string().nullish(),
});
