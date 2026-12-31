import { useUser } from '@clerk/clerk-react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  LoaderCircle,
  Pencil,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  useDeleteEndeavor,
  useUpdateEndeavor,
  useUserEndeavorsWithPlatforms,
} from '@/api/endeavors'
import { AddPlatformForm, extractUsername } from '@/components/AddPlatformPopover'
import { PlatformIcon, getPlatformMeta } from '@/components/PlatformIcon'
import { ThemeDropdown } from '@/components/ThemeToggle'
import { mergeOrder, readSavedOrder, saveOrder, sortEndeavorsByOrder } from '@/lib/card-order'
import { PLATFORM_COLOR_PREVIEWS, usePlatformColorsPreference } from '@/lib/heatmap-colors'
import { useYearSwitcherMode } from '@/lib/year-switcher'
import { useTheme } from '@/providers/ThemeProvider'

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
})

function SettingsPage() {
  const { user } = useUser()
  const userId = user?.id ?? ''
  const { data: endeavors } = useUserEndeavorsWithPlatforms(userId)
  const deleteEndeavor = useDeleteEndeavor()
  const updateEndeavor = useUpdateEndeavor()
  const { resolvedTheme } = useTheme()
  const [usePlatformColors, setUsePlatformColors] = usePlatformColorsPreference()
  const [yearMode, setYearMode] = useYearSwitcherMode()

  const [cardOrder, setCardOrder] = useState<number[]>([])
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [dragOffsetY, setDragOffsetY] = useState(0)
  const [deletingPlatformId, setDeletingPlatformId] = useState<number | null>(null)
  const [editingPlatformId, setEditingPlatformId] = useState<number | null>(null)
  const [editingUsername, setEditingUsername] = useState('')
  const [editError, setEditError] = useState<string | null>(null)

  const rowRefs = useRef(new Map<number, HTMLDivElement>())
  const dragStateRef = useRef<{
    platformId: number
    startY: number
    currentY: number
  } | null>(null)
  const orderRef = useRef<number[]>([])

  useEffect(() => {
    if (!endeavors) return
    const merged = mergeOrder(endeavors, readSavedOrder(userId))
    setCardOrder((prev) => {
      if (prev.length === merged.length && prev.every((id, idx) => id === merged[idx])) {
        return prev
      }
      return merged
    })
  }, [endeavors, userId])

  useEffect(() => {
    orderRef.current = cardOrder
  }, [cardOrder])

  const orderedEndeavors = useMemo(() => {
    if (!endeavors) return []
    return sortEndeavorsByOrder(endeavors, cardOrder)
  }, [endeavors, cardOrder])

  const commitOrder = useCallback(
    (nextOrder: number[]) => {
      orderRef.current = nextOrder
      setCardOrder(nextOrder)
      saveOrder(userId, nextOrder)
    },
    [userId],
  )

  const movePlatform = useCallback(
    (platformId: number, direction: -1 | 1) => {
      const currentOrder = orderRef.current
      const index = currentOrder.indexOf(platformId)
      if (index === -1) return

      const targetIndex = index + direction
      if (targetIndex < 0 || targetIndex >= currentOrder.length) return

      const nextOrder = [...currentOrder]
      ;[nextOrder[index], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[index]]
      commitOrder(nextOrder)
    },
    [commitOrder],
  )

  const handleDragStart = useCallback(
    (platformId: number, event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return
      event.preventDefault()

      dragStateRef.current = {
        platformId,
        startY: event.clientY,
        currentY: event.clientY,
      }
      setDraggingId(platformId)
      setDragOffsetY(0)
    },
    [],
  )

  useEffect(() => {
    if (draggingId === null) return

    const handlePointerMove = (event: PointerEvent) => {
      const state = dragStateRef.current
      if (!state) return

      state.currentY = event.clientY
      const offset = state.currentY - state.startY
      setDragOffsetY(offset)

      const draggedEl = rowRefs.current.get(state.platformId)
      if (!draggedEl) return

      const draggedRect = draggedEl.getBoundingClientRect()
      const draggedCenterY = draggedRect.top + draggedRect.height / 2
      const currentOrder = orderRef.current
      const currentIndex = currentOrder.indexOf(state.platformId)
      if (currentIndex === -1) return

      if (currentIndex > 0) {
        const prevId = currentOrder[currentIndex - 1]
        const prevEl = rowRefs.current.get(prevId)
        if (prevEl) {
          const prevRect = prevEl.getBoundingClientRect()
          const prevMidY = prevRect.top + prevRect.height / 2
          if (draggedCenterY < prevMidY) {
            const nextOrder = [...currentOrder]
            nextOrder[currentIndex - 1] = state.platformId
            nextOrder[currentIndex] = prevId
            const draggedLayoutTop = draggedRect.top - offset
            const slotShift = draggedLayoutTop - prevRect.top
            state.startY -= slotShift
            setDragOffsetY(state.currentY - state.startY)
            commitOrder(nextOrder)
            return
          }
        }
      }

      if (currentIndex < currentOrder.length - 1) {
        const nextId = currentOrder[currentIndex + 1]
        const nextEl = rowRefs.current.get(nextId)
        if (nextEl) {
          const nextRect = nextEl.getBoundingClientRect()
          const nextMidY = nextRect.top + nextRect.height / 2
          if (draggedCenterY > nextMidY) {
            const nextOrder = [...currentOrder]
            nextOrder[currentIndex + 1] = state.platformId
            nextOrder[currentIndex] = nextId
            const draggedLayoutBottom = draggedRect.bottom - offset
            const slotShift = nextRect.bottom - draggedLayoutBottom
            state.startY += slotShift
            setDragOffsetY(state.currentY - state.startY)
            commitOrder(nextOrder)
          }
        }
      }
    }

    const handlePointerUp = () => {
      dragStateRef.current = null
      setDraggingId(null)
      setDragOffsetY(0)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [draggingId, commitOrder])

  async function handleRemove(platformId: number) {
    setDeletingPlatformId(platformId)
    try {
      await deleteEndeavor.mutateAsync({ userId, platformId })
      if (editingPlatformId === platformId) {
        setEditingPlatformId(null)
        setEditingUsername('')
        setEditError(null)
      }
    } catch (error) {
      console.error('Failed to delete endeavor:', error)
    } finally {
      setDeletingPlatformId(null)
    }
  }

  function startEditing(platformId: number, currentUsername: string) {
    setEditingPlatformId(platformId)
    setEditingUsername(currentUsername)
    setEditError(null)
  }

  function cancelEditing() {
    setEditingPlatformId(null)
    setEditingUsername('')
    setEditError(null)
  }

  async function handleSaveEdit(platformId: number, currentUsername: string) {
    const clean = extractUsername(editingUsername)
    if (!clean) {
      setEditError('Enter a username.')
      return
    }
    if (clean === currentUsername) {
      cancelEditing()
      return
    }

    setEditError(null)
    try {
      await updateEndeavor.mutateAsync({ userId, platformId, username: clean })
      cancelEditing()
    } catch (error: unknown) {
      setEditError(error instanceof Error ? error.message : 'Failed to update username.')
    }
  }

  return (
    <main className='mx-auto flex w-full max-w-2xl flex-col gap-6 py-6 sm:py-8'>
      <div>
        <h1 className='text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl dark:text-white'>
          Settings
        </h1>
        <p className='mt-1 text-sm text-zinc-500 dark:text-zinc-400'>
          Manage your connected platforms, display order, and appearance.
        </p>
      </div>

      {/* Connected platforms */}
      <section className='rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.12] dark:bg-[#121217]'>
        <div className='mb-4 flex items-baseline justify-between gap-3'>
          <div>
            <h2 className='text-sm font-semibold text-zinc-950 dark:text-white'>
              Connected platforms
            </h2>
            <p className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
              Drag rows or use the arrows to change card order on your dashboard.
            </p>
          </div>
          {orderedEndeavors.length > 0 && (
            <span className='shrink-0 font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400'>
              {orderedEndeavors.length}
            </span>
          )}
        </div>

        {orderedEndeavors.length === 0 ? (
          <div className='rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500 dark:border-white/[0.1] dark:text-zinc-400'>
            No platforms connected yet. Add one below to start tracking.
          </div>
        ) : (
          <div className='flex flex-col gap-2'>
            {orderedEndeavors.map((item, index) => {
              const isDragging = draggingId === item.platformId
              const isDeleting = deletingPlatformId === item.platformId
              const isEditing = editingPlatformId === item.platformId
              const isFirst = index === 0
              const isLast = index === orderedEndeavors.length - 1
              const canReorder = orderedEndeavors.length > 1
              const meta = getPlatformMeta(item.platformTitle)

              return (
                <div
                  key={[item.userId, item.platformTitle].join('-')}
                  ref={(el) => {
                    if (el) {
                      rowRefs.current.set(item.platformId, el)
                    } else {
                      rowRefs.current.delete(item.platformId)
                    }
                  }}
                  className={[
                    'flex flex-col gap-2.5 rounded-xl border px-3 py-2.5 transition-shadow select-none',
                    isDragging
                      ? 'relative z-20 border-emerald-500/60 bg-white shadow-xl shadow-black/15 ring-1 ring-emerald-500/30 dark:border-emerald-400/50 dark:bg-[#18181e] dark:shadow-black/60'
                      : isEditing
                        ? 'relative z-10 border-emerald-500/50 bg-white dark:border-emerald-400/40 dark:bg-[#18181e]'
                        : 'relative z-0 border-zinc-200/80 bg-zinc-50/60 dark:border-white/[0.08] dark:bg-[#18181e]',
                  ].join(' ')}
                  style={
                    isDragging
                      ? {
                          transform: `translate3d(0, ${dragOffsetY}px, 0) scale(1.01)`,
                        }
                      : undefined
                  }
                >
                  <div className='flex items-center justify-between gap-3'>
                    <div className='flex min-w-0 items-center gap-2.5'>
                      {canReorder && !isEditing && (
                        <button
                          type='button'
                          onPointerDown={(event) => handleDragStart(item.platformId, event)}
                          onKeyDown={(event) => {
                            if (event.key === 'ArrowUp') {
                              event.preventDefault()
                              movePlatform(item.platformId, -1)
                            } else if (event.key === 'ArrowDown') {
                              event.preventDefault()
                              movePlatform(item.platformId, 1)
                            }
                          }}
                          aria-label={`Drag to reorder ${item.platformTitle}`}
                          title='Drag to reorder'
                          className='-ml-1 inline-flex h-8 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-200/70 hover:text-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:cursor-grabbing dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
                        >
                          <GripVertical aria-hidden='true' className='h-4 w-4' />
                        </button>
                      )}

                      <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200/80 bg-white text-zinc-700 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200'>
                        <PlatformIcon platform={item.platformTitle} className='h-4 w-4' />
                      </span>

                      <div className='min-w-0'>
                        <div className='truncate text-sm font-medium text-zinc-950 dark:text-white'>
                          {item.platformTitle}
                        </div>
                        {!isEditing && (
                          <div className='truncate font-mono text-xs text-zinc-500 dark:text-zinc-300'>
                            @{item.username}
                          </div>
                        )}
                      </div>
                    </div>

                    {!isEditing && (
                      <div className='flex shrink-0 items-center gap-0.5'>
                        {canReorder && (
                          <>
                            <button
                              type='button'
                              disabled={isFirst}
                              onClick={() => movePlatform(item.platformId, -1)}
                              aria-label={`Move ${item.platformTitle} up`}
                              title='Move up'
                              className='inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-950 focus:outline-none disabled:cursor-not-allowed disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
                            >
                              <ChevronUp aria-hidden='true' className='h-4 w-4' />
                            </button>
                            <button
                              type='button'
                              disabled={isLast}
                              onClick={() => movePlatform(item.platformId, 1)}
                              aria-label={`Move ${item.platformTitle} down`}
                              title='Move down'
                              className='inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-950 focus:outline-none disabled:cursor-not-allowed disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
                            >
                              <ChevronDown aria-hidden='true' className='h-4 w-4' />
                            </button>
                          </>
                        )}

                        <button
                          type='button'
                          onClick={() => startEditing(item.platformId, item.username)}
                          aria-label={`Edit ${item.platformTitle} username`}
                          title='Edit username'
                          className='inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-950 focus:outline-none dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white'
                        >
                          <Pencil aria-hidden='true' className='h-3.5 w-3.5' />
                        </button>

                        <button
                          type='button'
                          disabled={isDeleting || deleteEndeavor.isPending}
                          onClick={() => handleRemove(item.platformId)}
                          aria-label={`Remove ${item.platformTitle}`}
                          title='Remove connection'
                          className='inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-500/10 hover:text-red-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-red-500/15 dark:hover:text-red-400'
                        >
                          {isDeleting ? (
                            <LoaderCircle aria-hidden='true' className='h-4 w-4 animate-spin' />
                          ) : (
                            <Trash2 aria-hidden='true' className='h-4 w-4' />
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing && (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault()
                        handleSaveEdit(item.platformId, item.username)
                      }}
                      className='flex flex-col gap-2'
                    >
                      <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                        <div className='flex h-9 min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-zinc-200 bg-white transition-colors focus-within:border-zinc-400 dark:border-white/[0.14] dark:bg-[#121217] dark:focus-within:border-white/[0.32]'>
                          <span className='shrink-0 pl-2.5 font-mono text-xs text-zinc-400 select-none dark:text-zinc-400'>
                            {meta.prefix}
                          </span>
                          <input
                            type='text'
                            autoFocus
                            autoCapitalize='none'
                            autoCorrect='off'
                            spellCheck={false}
                            value={editingUsername}
                            onChange={(e) => {
                              setEditingUsername(e.target.value)
                              if (editError) setEditError(null)
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                e.preventDefault()
                                cancelEditing()
                              }
                            }}
                            placeholder={meta.placeholder}
                            disabled={updateEndeavor.isPending}
                            className='h-full min-w-0 flex-1 bg-transparent pr-2.5 pl-0.5 font-mono text-sm text-zinc-950 placeholder-zinc-400 focus:outline-none disabled:opacity-50 dark:text-white dark:placeholder-zinc-500'
                          />
                        </div>

                        <div className='flex shrink-0 items-center justify-end gap-1.5'>
                          <button
                            type='button'
                            onClick={cancelEditing}
                            disabled={updateEndeavor.isPending}
                            className='inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-950 focus:outline-none disabled:opacity-50 dark:border-white/[0.1] dark:bg-[#121217] dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                          >
                            <X aria-hidden='true' className='h-3.5 w-3.5' />
                            <span>Cancel</span>
                          </button>
                          <button
                            type='submit'
                            disabled={updateEndeavor.isPending || !editingUsername.trim()}
                            className='inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 dark:disabled:bg-white/[0.08] dark:disabled:text-zinc-500'
                          >
                            {updateEndeavor.isPending ? (
                              <LoaderCircle aria-hidden='true' className='h-3.5 w-3.5 animate-spin' />
                            ) : (
                              <Check aria-hidden='true' className='h-3.5 w-3.5' />
                            )}
                            <span>Save</span>
                          </button>
                        </div>
                      </div>

                      {editError && (
                        <p role='alert' className='text-xs font-medium text-red-600 dark:text-red-400'>
                          {editError}
                        </p>
                      )}
                    </form>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Add platform */}
      <section className='rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.12] dark:bg-[#121217]'>
        <div className='mb-4'>
          <h2 className='text-sm font-semibold text-zinc-950 dark:text-white'>Add platform</h2>
          <p className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
            Connect another profile to include its activity on your dashboard.
          </p>
        </div>
        <AddPlatformForm />
      </section>

      {/* Preferences */}
      <section className='rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 dark:border-white/[0.12] dark:bg-[#121217]'>
        <div className='mb-4'>
          <h2 className='text-sm font-semibold text-zinc-950 dark:text-white'>Preferences</h2>
        </div>

        <div className='flex flex-col divide-y divide-zinc-200/70 dark:divide-white/[0.08]'>
          <div className='flex flex-wrap items-center justify-between gap-4 pb-4'>
            <div>
              <div className='text-sm font-medium text-zinc-900 dark:text-zinc-100'>Theme</div>
              <p className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
                Choose dark, light, or match your system preference.
              </p>
            </div>
            <ThemeDropdown />
          </div>

          <div className='flex items-center justify-between gap-4 py-4'>
            <div>
              <div className='text-sm font-medium text-zinc-900 dark:text-zinc-100'>
                Global year switcher
              </div>
              <p className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
                Change the year for all platforms at once. Turn off to switch years per card.
              </p>
            </div>
            <button
              type='button'
              role='switch'
              aria-checked={yearMode === 'global'}
              aria-label='Use global year switcher'
              onClick={() => setYearMode(yearMode === 'global' ? 'per-platform' : 'global')}
              className={[
                'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60',
                yearMode === 'global'
                  ? 'border-emerald-600 bg-emerald-600 dark:border-emerald-500 dark:bg-emerald-500'
                  : 'border-zinc-300 bg-zinc-200 dark:border-white/[0.14] dark:bg-[#22222a]',
              ].join(' ')}
            >
              <span
                aria-hidden='true'
                className={[
                  'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150',
                  yearMode === 'global' ? 'translate-x-5.5' : 'translate-x-1',
                ].join(' ')}
              />
            </button>
          </div>

          <div className='flex flex-col gap-3 pt-4'>
            <div className='flex items-center justify-between gap-4'>
              <div>
                <div className='text-sm font-medium text-zinc-900 dark:text-zinc-100'>
                  Platform colors
                </div>
                <p className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
                  Use a distinct heatmap color for each platform instead of unified green.
                </p>
              </div>
              <button
                type='button'
                role='switch'
                aria-checked={usePlatformColors}
                aria-label='Use different colors per platform'
                onClick={() => setUsePlatformColors(!usePlatformColors)}
                className={[
                  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60',
                  usePlatformColors
                    ? 'border-emerald-600 bg-emerald-600 dark:border-emerald-500 dark:bg-emerald-500'
                    : 'border-zinc-300 bg-zinc-200 dark:border-white/[0.14] dark:bg-[#22222a]',
                ].join(' ')}
              >
                <span
                  aria-hidden='true'
                  className={[
                    'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-150',
                    usePlatformColors ? 'translate-x-5.5' : 'translate-x-1',
                  ].join(' ')}
                />
              </button>
            </div>

            <div
              className={[
                'flex flex-wrap items-center gap-x-4 gap-y-2 pt-0.5 transition-opacity',
                usePlatformColors ? 'opacity-100' : 'opacity-65',
              ].join(' ')}
            >
              {PLATFORM_COLOR_PREVIEWS.map(({ name, palette }) => {
                const ramp = resolvedTheme === 'dark' ? palette.dark : palette.light

                return (
                  <div key={name} className='flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400'>
                    <span>{name}</span>
                    <div className='flex items-center gap-[2px]' aria-hidden='true'>
                      {ramp.slice(1).map((color, idx) => (
                        <span
                          key={idx}
                          className='h-2.5 w-2.5 rounded-[2px]'
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
