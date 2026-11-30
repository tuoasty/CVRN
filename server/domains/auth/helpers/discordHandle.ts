export function toDiscordHandle(name: string | null): string | null {
    return name ? name.replace(/#0$/, "") : name;
}
