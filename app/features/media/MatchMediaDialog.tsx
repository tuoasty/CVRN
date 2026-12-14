"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clapperboard } from 'lucide-react'
import { Button } from '@/app/components/ui/button'
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/app/components/ui/dialog'
import MatchMediaSlotPanel from '@/app/features/media/MatchMediaSlot'
import MatchResultsPanel from '@/app/features/media/MatchResultsPanel'
import { useGroups } from '@/app/admin/AdminRoleProvider'
import { allowedMediaTypes } from '@/shared/auth/mediaAccess'
import type { MatchMvp } from '@/server/domains/match'
import type { MediaPost } from '@/server/domains/media'

interface MatchMediaDialogProps {
    matchId: string
    match: { status: string | null; is_forfeit: boolean | null }
    mvp: MatchMvp | null
    mediaPosts: MediaPost[]
    defaultTitle?: string
}

export default function MatchMediaDialog({ matchId, match, mvp, mediaPosts, defaultTitle }: MatchMediaDialogProps) {
    const router = useRouter()
    const [open, setOpen] = useState(false)
    const canResults = allowedMediaTypes(useGroups()).includes('results')

    const gfx = mediaPosts.find(p => p.type === 'gfx') ?? null
    const vod = mediaPosts.find(p => p.type === 'video') ?? null
    const results = mediaPosts.find(p => p.type === 'results') ?? null

    function handleChanged() {
        router.refresh()
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="rounded-sm gap-1.5">
                    <Clapperboard className="h-4 w-4" />
                    Match Media
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Match Media</DialogTitle>
                    <DialogDescription>
                        One Pick&apos;ems graphic, one VOD and one Results graphic per match. Removing one unlinks the post and keeps it in the media feed.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-6">
                    <MatchMediaSlotPanel slot="gfx" matchId={matchId} current={gfx} onChanged={handleChanged} defaultTitle={defaultTitle} />
                    <MatchMediaSlotPanel slot="video" matchId={matchId} current={vod} onChanged={handleChanged} defaultTitle={defaultTitle} />
                    {canResults && (
                        <MatchResultsPanel
                            matchId={matchId}
                            match={match}
                            mvp={mvp}
                            current={results}
                            defaultTitle={defaultTitle}
                            onChanged={handleChanged}
                            onPartial={handleChanged}
                        />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}
