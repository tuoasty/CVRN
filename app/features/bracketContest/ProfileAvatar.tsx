"use client";

import {useState} from "react";
import {cn} from "@/lib/utils";

function defaultAvatar(index: number): string {
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

export function ProfileAvatar({avatarUrl, defaultAvatarIndex, size = 28, className}: {
    avatarUrl: string | null;
    defaultAvatarIndex: number;
    size?: number;
    className?: string;
}) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const src = avatarUrl && avatarUrl !== failedUrl ? avatarUrl : defaultAvatar(defaultAvatarIndex);
    return (
        <img
            src={src}
            alt=""
            width={size}
            height={size}
            loading="lazy"
            onError={() => setFailedUrl(avatarUrl)}
            className={cn("shrink-0 bg-muted object-cover", className)}
            style={{width: size, height: size}}
        />
    );
}
