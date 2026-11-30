export const LOGIN_PATH = "/auth/login";

export function buildLoginHref(pathname: string, search: string): string {
    return `${LOGIN_PATH}?returnUrl=${encodeURIComponent(pathname + search)}`;
}

export function isLoginPath(pathname: string): boolean {
    return pathname === LOGIN_PATH;
}
