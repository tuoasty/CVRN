"use client"

import { useState } from 'react'
import { Medal } from 'lucide-react'
import { Button } from '@/app/components/ui/button'
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/app/components/ui/dialog'
import MatchResultsPanel, { type MatchResultsProps } from '@/app/features/media/MatchResultsPanel'
import { resultsSlotState } from '@/app/features/media/model/resultsSlot'
import { cn } from '@/lib/utils'

export default function MatchResultsSlotButton(props: MatchResultsProps & { onChanged?: () => void }) {
    const { match, mvp, current, onChanged } = props
    const [open, setOpen] = useState(false)
    const state = resultsSlotState({ match, mvp, post: current })

    return (
        <>
            <span title={state.title} className={cn('inline-flex', state.disabled && 'cursor-not-allowed')}>
                <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                        'h-10 w-10 sm:h-8 sm:w-8 p-0 rounded-sm',
                        state.isSet ? 'text-success hover:text-success' : 'text-muted-foreground/50',
                    )}
                    aria-label={state.title}
                    disabled={state.disabled}
                    onClick={() => setOpen(true)}
                >
                    <Medal className="h-4 w-4" aria-hidden="true" />
                </Button>
            </span>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Match results</DialogTitle>
                        <DialogDescription>
                            The MVP and an optional Results graphic. One graphic per match.
                        </DialogDescription>
                    </DialogHeader>
                    <MatchResultsPanel
                        {...props}
                        onChanged={() => { setOpen(false); onChanged?.() }}
                        onPartial={() => onChanged?.()}
                    />
                </DialogContent>
            </Dialog>
        </>
    )
}
