import { useUser } from '@clerk/clerk-react'
import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useMemo, useState } from 'react'

import { useUserEndeavorsWithPlatforms } from '@/api/endeavors'
import { AddPlatformForm, AddPlatformPopover } from '@/components/AddPlatformPopover'
import { Activity } from '@/components/heatmap/Activity'
import { YearNavigation } from '@/components/heatmap/YearNavigation'
import { DotmSquare12 } from '@/components/ui/dotm-square-12'
import { mergeOrder, readSavedOrder, sortEndeavorsByOrder } from '@/lib/card-order'
import { useYearSwitcherMode } from '@/lib/year-switcher'

export const Route = createFileRoute('/')({
  component: IndexPage,
})

function IndexPage() {
  const { user } = useUser()
  const userId = user?.id ?? ''
  const { data: endeavors } = useUserEndeavorsWithPlatforms(userId)
  const [yearMode] = useYearSwitcherMode()

  const currentYear = new Date().getFullYear()
  const [globalYear, setGlobalYear] = useState(currentYear)
  const [minYearsByPlatform, setMinYearsByPlatform] = useState<Record<number, number>>({})

  const orderedEndeavors = useMemo(() => {
    if (!endeavors) return []
    const order = mergeOrder(endeavors, readSavedOrder(userId))
    return sortEndeavorsByOrder(endeavors, order)
  }, [endeavors, userId])

  const handleAvailableYears = useCallback((platformId: number, years: number[]) => {
    if (years.length === 0) return
    const earliest = years[0]
    setMinYearsByPlatform((prev) => {
      if (prev[platformId] === earliest) return prev
      return { ...prev, [platformId]: earliest }
    })
  }, [])

  const globalMinYear = useMemo(() => {
    const activeIds = new Set(orderedEndeavors.map((e) => e.platformId))
    const reported = Object.entries(minYearsByPlatform)
      .filter(([id]) => activeIds.has(Number(id)))
      .map(([, year]) => year)

    return reported.length > 0 ? Math.min(...reported) : currentYear
  }, [minYearsByPlatform, orderedEndeavors, currentYear])

  const hasNoEndeavors = Array.isArray(endeavors) && endeavors.length === 0
  const hasEndeavors = orderedEndeavors.length > 0
  const isGlobalYear = yearMode === 'global'

  return (
    <main className='grid min-w-0 gap-5 py-6 sm:py-8'>
      {hasEndeavors && (
        <div
          className={[
            'mx-auto flex w-full max-w-6xl items-center gap-3',
            isGlobalYear ? 'justify-between' : 'justify-end',
          ].join(' ')}
        >
          {isGlobalYear && (
            <div className='rounded-lg border border-zinc-200/90 bg-white px-1 py-0.5 dark:border-white/[0.14] dark:bg-[#18181e]'>
              <YearNavigation
                selectedYear={globalYear}
                minYear={globalMinYear}
                maxYear={currentYear}
                onYearChange={setGlobalYear}
              />
            </div>
          )}
          <AddPlatformPopover />
        </div>
      )}

      {hasNoEndeavors && (
        <section className='mx-auto flex w-full max-w-lg flex-col items-center rounded-2xl border border-zinc-200/80 bg-white px-6 py-10 text-center transition-colors sm:px-10 sm:py-12 dark:border-white/[0.12] dark:bg-[#121217]'>
          <div className='mb-5 flex size-14 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400'>
            <DotmSquare12 ariaLabel='No connections yet' size={36} dotSize={4} speed={1.1} bloom />
          </div>

          <h1 className='text-lg font-semibold tracking-tight text-zinc-950 sm:text-xl dark:text-white'>
            Connect your first platform
          </h1>
          <p className='mt-2 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-300'>
            Choose a platform and enter your username to build your activity heatmap.
          </p>

          <div className='mt-6 w-full text-left'>
            <AddPlatformForm autoFocus />
          </div>
        </section>
      )}

      {orderedEndeavors.map((e) => (
        <div className='min-w-0' key={[e.userId, e.platformTitle].join('-')}>
          <Activity
            username={e.username ?? ''}
            platform={e.platformTitle ?? ''}
            year={isGlobalYear ? globalYear : undefined}
            onAvailableYears={(years) => handleAvailableYears(e.platformId, years)}
          />
        </div>
      ))}
    </main>
  )
}
