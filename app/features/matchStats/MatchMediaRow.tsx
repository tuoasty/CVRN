"use client";

import {useState, type CSSProperties} from "react";
import Image from "next/image";
import {cn} from "@/lib/utils";
import type {MediaPost} from "@/server/domains/media";
import GFXImageDialog from "@/app/features/media/GFXImageDialog";
import MatchVodSection, {MatchVodHeader, MatchVodPlayer} from "@/app/features/media/MatchVodSection";
import {postRatio} from "@/app/(public)/home/model/ratio";
import {resultsShare, VIDEO_RATIO} from "./model/matchGraphics";

type Props = {vod: MediaPost | null; results: MediaPost | null};

function ResultsButton({post, className, style}: {post: MediaPost; className?: string; style?: CSSProperties}) {
    const [open, setOpen] = useState(false);
    if (!post.image_url) return null;
    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={`View ${post.title} full size`}
                className={cn(
                    "relative block w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                    className,
                )}
                style={{aspectRatio: postRatio(post), ...style}}
            >
                <Image src={post.image_url} alt="" fill sizes="(max-width: 1024px) 100vw, 560px" className="object-contain" />
            </button>
            <GFXImageDialog url={post.image_url} title={post.title} open={open} onOpenChange={setOpen} />
        </>
    );
}

export default function MatchMediaRow({vod, results}: Props) {
    const video = vod?.video_url ? vod : null;
    const graphic = results?.image_url ? results : null;

    if (!graphic) return video ? <MatchVodSection post={video} /> : null;

    if (!video) {
        const ratio = postRatio(graphic);
        return (
            <section>
                <ResultsButton post={graphic} className="mx-auto" style={{maxWidth: `min(100%, calc((100vh - 12rem) * ${ratio}))`}} />
            </section>
        );
    }

    const share = resultsShare(postRatio(graphic));

    return (
        <section
            className="flex flex-col gap-y-3 lg:mx-auto lg:grid lg:max-w-[var(--row)] lg:gap-x-10 lg:[grid-template-columns:var(--cols)]"
            style={{
                "--cols": `minmax(0,${VIDEO_RATIO}fr) minmax(0,${share}fr)`,
                "--row": `min(100%, calc((100vh - 12rem) * ${VIDEO_RATIO + share} + 2.5rem))`,
            } as CSSProperties}
        >
            <ResultsButton post={graphic} className="mb-5 self-start lg:col-start-2 lg:row-start-2 lg:mb-0" />
            <MatchVodHeader post={video} className="lg:col-start-1 lg:row-start-1" />
            <MatchVodPlayer post={video} className="lg:col-start-1 lg:row-start-2" />
        </section>
    );
}
