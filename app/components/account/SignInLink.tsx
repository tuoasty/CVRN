"use client";

import type {MouseEvent} from "react";
import {usePathname} from "next/navigation";
import {cn} from "@/lib/utils";
import {drawerLabelClass, drawerRowClass, rowStyle} from "@/app/components/public/navigation/island/IslandDrawer";
import {LOGIN_PATH, buildLoginHref, isLoginPath} from "./loginHref";

const SEGMENT = cn(
    "flex items-center px-3 text-xs font-semibold text-foreground underline-offset-[5px] hover:underline hover:decoration-2",
    "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",
);

export function SignInLink({variant, onNavigate}: {variant: "segment" | "row"; onNavigate?(): void}) {
    const pathname = usePathname();
    if (isLoginPath(pathname)) return null;

    function goToLogin(event: MouseEvent<HTMLAnchorElement>) {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onNavigate?.();
        window.location.assign(buildLoginHref(window.location.pathname, window.location.search));
    }

    if (variant === "segment") {
        return (
            <a href={LOGIN_PATH} onClick={goToLogin} className={SEGMENT}>
                Sign in
            </a>
        );
    }

    return (
        <a href={LOGIN_PATH} onClick={goToLogin} className={cn(drawerRowClass("row"), "text-foreground")} style={rowStyle(0)}>
            <span className={drawerLabelClass()}>Sign in</span>
        </a>
    );
}
