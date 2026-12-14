"use client"

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { Button } from '@/app/components/ui/button'
import { Input } from '@/app/components/ui/input'
import { Label } from '@/app/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs'
import {
    Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from '@/app/components/ui/select'
import { saveMatchResultAction } from '@/app/actions/match.actions'
import { mutateAllMedia } from '@/app/hooks/useMediaPosts'
import { mutateMatchMvps, useMatchResultCandidates } from '@/app/hooks/useMatchMvps'
import { FilledSlot, PickExisting } from '@/app/features/media/MatchMediaSlot'
import AuthorPicker, { type AuthorSelection } from '@/app/features/media/AuthorPicker'
import ImageDropzone from '@/app/features/media/ImageDropzone'
import { resultPickerGroups, resultsSlotState } from '@/app/features/media/model/resultsSlot'
import { compressImage } from '@/app/utils/imageCompression'
import { clientLogger } from '@/app/utils/clientLogger'
import { toast } from '@/app/utils/toast'
import { isResultOpen } from '@/shared/volleyball/matchResult'
import type { MatchMvp } from '@/server/domains/match'
import type { MediaPost } from '@/server/domains/media'

export type MatchResultsProps = {
    matchId: string
    match: { status: string | null; is_forfeit: boolean | null }
    mvp: MatchMvp | null
    current: MediaPost | null
    defaultTitle?: string
}

type PanelProps = MatchResultsProps & { onChanged: () => void; onPartial: () => void }

export default function MatchResultsPanel(props: PanelProps) {
    const { match, current, mvp, onChanged } = props

    if (!isResultOpen(match)) {
        if (current) {
            return (
                <div className="space-y-2">
                    <FilledSlot label="Results" post={current} onChanged={onChanged} />
                    <p className="text-xs text-muted-foreground">
                        The match is not completed, so this graphic is hidden from the site.
                    </p>
                </div>
            )
        }
        return (
            <div className="space-y-2">
                <Label>Results</Label>
                <p className="text-sm text-muted-foreground">{resultsSlotState({ match, mvp, post: null }).title}.</p>
            </div>
        )
    }

    return <OpenResults {...props} />
}

function OpenResults({ matchId, mvp, current, defaultTitle, onChanged, onPartial }: PanelProps) {
    const { teams, isLoading, error } = useMatchResultCandidates(matchId)
    const groups = useMemo(() => resultPickerGroups(teams, mvp), [teams, mvp])

    const [playerId, setPlayerId] = useState<string>(mvp?.playerId ?? '')
    const [title, setTitle] = useState(defaultTitle ?? '')
    const [author, setAuthor] = useState<AuthorSelection | null>(null)
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [preview, setPreview] = useState<string | null>(null)
    const [compressing, setCompressing] = useState(false)
    const [saving, setSaving] = useState(false)

    const noPlayers = !isLoading && !error && groups.length === 0
    const unchanged = playerId === (mvp?.playerId ?? '') && !imageFile
    const canSave = !!playerId && !compressing && !saving && !unchanged && !noPlayers

    async function acceptFile(file: File) {
        if (!file.type.startsWith('image/')) return
        setCompressing(true)
        try {
            const compressed = await compressImage(file, { maxDimension: 1920 })
            setImageFile(compressed)
            setPreview(URL.createObjectURL(compressed))
        } catch (err) {
            clientLogger.error('MatchResultsPanel', 'Image compression failed', { err })
            toast.error('Failed to process image')
        } finally {
            setCompressing(false)
        }
    }

    async function save(graphic: { imageFile?: File; postId?: string }): Promise<boolean> {
        setSaving(true)
        try {
            const formData = new FormData()
            formData.set('matchId', matchId)
            formData.set('playerId', playerId)
            if (graphic.imageFile) {
                formData.set('imageFile', graphic.imageFile)
                formData.set('title', title.trim())
                if (author) formData.set('authorId', author.id)
            }
            if (graphic.postId) formData.set('postId', graphic.postId)

            const result = await saveMatchResultAction(formData)
            if (!result.ok) { toast.error(result.error.message); return false }

            await Promise.all([mutateAllMedia(), mutateMatchMvps()])
            if (result.value.graphicError) {
                toast.error(`MVP saved, but the graphic failed: ${result.value.graphicError}`)
                onPartial()
                return false
            }
            toast.success('Results saved')
            onChanged()
            return true
        } catch (err) {
            clientLogger.error('MatchResultsPanel', 'Unexpected error', { err })
            toast.error('Unexpected error')
            return false
        } finally {
            setSaving(false)
        }
    }

    async function handleSave() {
        if (!canSave) return
        if (imageFile && !title.trim()) { toast.error('Title is required'); return }
        await save(imageFile ? { imageFile } : {})
    }

    async function handlePick(postId: string): Promise<boolean> {
        if (!playerId) { toast.error('Pick the MVP first'); return false }
        return save({ postId })
    }

    return (
        <div className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor={`results-mvp-${matchId}`}>MVP</Label>
                {error ? (
                    <p className="text-sm text-destructive">Could not load players: {error}</p>
                ) : noPlayers ? (
                    <p className="text-sm text-muted-foreground">No players found on either roster for this match.</p>
                ) : (
                    <Select value={playerId} onValueChange={setPlayerId} disabled={isLoading || saving}>
                        <SelectTrigger id={`results-mvp-${matchId}`} className="rounded-sm">
                            <SelectValue placeholder={isLoading ? 'Loading players' : 'Pick a player'} />
                        </SelectTrigger>
                        <SelectContent>
                            {groups.map(group => (
                                <SelectGroup key={group.label}>
                                    <SelectLabel>{group.label}</SelectLabel>
                                    {group.players.map(p => (
                                        <SelectItem key={p.id} value={p.id}>
                                            <span className="flex items-center gap-2">
                                                <span className="relative h-5 w-5 shrink-0 overflow-hidden bg-muted">
                                                    {p.avatarUrl && (
                                                        <Image src={p.avatarUrl} alt="" fill sizes="20px" unoptimized className="object-cover" />
                                                    )}
                                                </span>
                                                <span className="truncate">{p.name}</span>
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </div>

            {current ? (
                <FilledSlot label="Results" post={current} onChanged={onChanged} />
            ) : (
                <div className="space-y-2">
                    <Label>Graphic (optional)</Label>
                    <Tabs defaultValue="new" className="space-y-3">
                        <TabsList>
                            <TabsTrigger value="new">Upload new</TabsTrigger>
                            <TabsTrigger value="existing">Pick existing</TabsTrigger>
                        </TabsList>
                        <TabsContent value="new" className="mt-0 space-y-3">
                            <ImageDropzone
                                preview={preview}
                                compressing={compressing}
                                onFile={acceptFile}
                                onClear={() => { setImageFile(null); setPreview(null) }}
                                clearLabel="Change"
                                previewMaxHeight="max-h-40"
                            />
                            {imageFile && (
                                <>
                                    <div className="space-y-1">
                                        <Label htmlFor={`results-title-${matchId}`}>Title</Label>
                                        <Input
                                            id={`results-title-${matchId}`}
                                            value={title}
                                            onChange={e => setTitle(e.target.value)}
                                            className="rounded-sm"
                                        />
                                    </div>
                                    <AuthorPicker value={author} onChange={setAuthor} />
                                </>
                            )}
                        </TabsContent>
                        <TabsContent value="existing" className="mt-0">
                            <PickExisting slot="results" label="Results" onPick={handlePick} />
                        </TabsContent>
                    </Tabs>
                </div>
            )}

            <div className="flex justify-end">
                <Button type="button" size="sm" className="rounded-sm" disabled={!canSave} onClick={handleSave}>
                    {saving ? 'Saving...' : imageFile ? 'Save results' : 'Save MVP'}
                </Button>
            </div>
        </div>
    )
}
