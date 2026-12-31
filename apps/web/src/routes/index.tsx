import { useUser } from '@clerk/clerk-react'
import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useUserEndeavorsWithPlatforms } from '@/api/endeavors'
import { AddPlatformForm, AddPlatformPopover } from '@/components/AddPlatformPopover'
import { Activity } from '@/components/heatmap/Activity'
import { DotmSquare12 } from '@/components/ui/dotm-square-12'

export const Route = createFileRoute('/')({
  component: IndexPage,
})

function getOrderStorageKey(userId: string) {
  return `heatmap-card-order:${userId}`
}

function readSavedOrder(userId: string): number[] {
  if (!userId) return []
  try {
    const raw = localStorage.getItem(getOrderStorageKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : []
  } catch {
    return []
  }
}

function saveOrder(userId: string, order: number[]) {
  if (!userId) return
  try {
    localStorage.setItem(getOrderStorageKey(userId), JSON.stringify(order))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function IndexPage() {
  const { user } = useUser()
  const userId = user?.id ?? ''
  const { data: endeavors, refetch } = useUserEndeavorsWithPlatforms(userId)

  const [cardOrder, setCardOrder] = useState<number[]>([])
  const [draggingId, setDraggingId] = useState<number | null>(null)
  const [dragOffsetY, setDragOffsetY] = useState(0)

  const cardRefs = useRef(new Map<number, HTMLDivElement>())
  const dragStateRef = useRef<{
    platformId: number
    startY: number
    currentY: number
  } | null>(null)
  const orderRef = useRef<number[]>([])

  // Sync saved order whenever endeavors or userId changes
  useEffect(() => {
    if (!endeavors) return
    const currentIds = endeavors.map((e) => e.platformId)
    const saved = readSavedOrder(userId)

    const merged = [
      ...saved.filter((id) => currentIds.includes(id)),
      ...currentIds.filter((id) => !saved.includes(id)),
    ]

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
    const byPlatformId = new Map(endeavors.map((e) => [e.platformId, e]))
    const result = cardOrder
      .map((id) => byPlatformId.get(id))
      .filter((e): e is NonNullable<typeof e> => e !== undefined)

    // Include any endeavor not yet reflected in cardOrder
    endeavors.forEach((e) => {
      if (!cardOrder.includes(e.platformId)) {
        result.push(e)
      }
    })
    return result
  }, [endeavors, cardOrder])

  const commitOrder = useCallback(
    (nextOrder: number[]) => {
      orderRef.current = nextOrder
      setCardOrder(nextOrder)
      saveOrder(userId, nextOrder)
    },
    [userId],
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

      const draggedEl = cardRefs.current.get(state.platformId)
      if (!draggedEl) return

      const draggedRect = draggedEl.getBoundingClientRect()
      const draggedCenterY = draggedRect.top + draggedRect.height / 2
      const currentOrder = orderRef.current
      const currentIndex = currentOrder.indexOf(state.platformId)
      if (currentIndex === -1) return

      // Check swap with previous card
      if (currentIndex > 0) {
        const prevId = currentOrder[currentIndex - 1]
        const prevEl = cardRefs.current.get(prevId)
        if (prevEl) {
          const prevRect = prevEl.getBoundingClientRect()
          const prevMidY = prevRect.top + prevRect.height / 2
          if (draggedCenterY < prevMidY) {
            const nextOrder = [...currentOrder]
            nextOrder[currentIndex - 1] = state.platformId
            nextOrder[currentIndex] = prevId
            // Shift startY by the untransformed slot distance so the card stays glued under the pointer
            const draggedLayoutTop = draggedRect.top - offset
            const slotShift = draggedLayoutTop - prevRect.top
            state.startY -= slotShift
            setDragOffsetY(state.currentY - state.startY)
            commitOrder(nextOrder)
            return
          }
        }
      }

      // Check swap with next card
      if (currentIndex < currentOrder.length - 1) {
        const nextId = currentOrder[currentIndex + 1]
        const nextEl = cardRefs.current.get(nextId)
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

  const handleMoveKeyDown = useCallback(
    (platformId: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
      event.preventDefault()

      const currentOrder = orderRef.current
      const index = currentOrder.indexOf(platformId)
      if (index === -1) return

      const targetIndex = event.key === 'ArrowUp' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= currentOrder.length) return

      const nextOrder = [...currentOrder]
      ;[nextOrder[index], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[index]]
      commitOrder(nextOrder)
    },
    [commitOrder],
  )

  const hasNoEndeavors = Array.isArray(endeavors) && endeavors.length === 0
  const hasEndeavors = orderedEndeavors.length > 0
  const canReorder = orderedEndeavors.length > 1

  return (
    <main className='grid min-w-0 gap-5 py-6 sm:py-8'>
      {hasEndeavors && (
        <div className='mx-auto flex w-full max-w-6xl items-center justify-between gap-3'>
          <span className='text-sm font-medium text-zinc-500 select-none dark:text-zinc-400'>
            {orderedEndeavors.length} {orderedEndeavors.length === 1 ? 'platform' : 'platforms'}
          </span>
          <AddPlatformPopover />
        </div>
      )}

      {hasNoEndeavors && (
        <section className='mx-auto flex w-full max-w-lg flex-col items-center rounded-2xl border border-zinc-200/80 bg-white px-6 py-10 text-center transition-colors sm:px-10 sm:py-12 dark:border-white/[0.08] dark:bg-[#111114]'>
          <div className='mb-5 flex size-14 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400'>
            <DotmSquare12 ariaLabel='No connections yet' size={36} dotSize={4} speed={1.1} bloom />
          </div>

          <h1 className='text-lg font-semibold tracking-tight text-zinc-950 sm:text-xl dark:text-zinc-50'>
            Connect your first platform
          </h1>
          <p className='mt-2 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400'>
            Choose a platform and enter your username to build your activity heatmap.
          </p>

          <div className='mt-6 w-full text-left'>
            <AddPlatformForm autoFocus />
          </div>
        </section>
      )}

      {orderedEndeavors.map((e) => {
        const isDragging = draggingId === e.platformId

        return (
          <div
            key={[e.userId, e.platformTitle].join('-')}
            ref={(el) => {
              if (el) {
                cardRefs.current.set(e.platformId, el)
              } else {
                cardRefs.current.delete(e.platformId)
              }
            }}
            className={['min-w-0', isDragging ? 'relative z-20' : 'relative z-0'].join(' ')}
            style={
              isDragging
                ? {
                    transform: `translate3d(0, ${dragOffsetY}px, 0) scale(1.01)`,
                  }
                : undefined
            }
          >
            <Activity
              userId={e.userId ?? ''}
              username={e.username ?? ''}
              platform={e.platformTitle ?? ''}
              platform_id={e.platformId ?? 0}
              refetch={refetch}
              isDragging={isDragging}
              canReorder={canReorder}
              onDragStart={(event) => handleDragStart(e.platformId, event)}
              onMoveKeyDown={(event) => handleMoveKeyDown(e.platformId, event)}
            />
          </div>
        )
      })}
    </main>
  )
}
