import { useQuery } from '@tanstack/react-query'
import { GripVertical, LoaderCircle, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import type { ActivityDataPoint } from '@/providers/heatmap.types'

import { useDeleteEndeavor } from '@/api/endeavors'
import { PlatformIcon } from '@/components/PlatformIcon'
import { Grid } from '@/components/heatmap/Grid'
import { YearNavigation } from '@/components/heatmap/YearNavigation'
import { DotmSquare5 } from '@/components/ui/dotm-square-5'
import { useProvider } from '@/providers/useProvider'

type HeatMapProps = {
  userId: string
  username: string
  platform: string
  platform_id: number
  refetch: any
  isDragging?: boolean
  canReorder?: boolean
  onDragStart?: (event: React.PointerEvent<HTMLButtonElement>) => void
  onMoveKeyDown?: (event: React.KeyboardEvent<HTMLButtonElement>) => void
}

export function Activity({
  userId,
  username,
  platform,
  platform_id,
  refetch,
  isDragging = false,
  canReorder = false,
  onDragStart,
  onMoveKeyDown,
}: HeatMapProps) {
  const provider = useProvider(platform)
  const currentYear = new Date().getFullYear()
  const deleteEndeavor = useDeleteEndeavor()

  const [selectedYear, setSelectedYear] = useState<number>(currentYear)
  const [minYear, setMinYear] = useState<number>(currentYear)
  const [maxYear, setMaxYear] = useState<number>(currentYear)
  const [clickedCell, setClickedCell] = useState<{ date: string; count: number } | null>(null)

  useEffect(() => {
    setClickedCell(null)
  }, [selectedYear, username, platform])

  const { data, isFetching, isError, error, isSuccess } = useQuery<ActivityDataPoint[]>({
    queryKey: ['heatmap', platform, username.trim(), selectedYear],
    queryFn: async () => provider.fetchData(username.trim(), selectedYear),
    retry: false,
    staleTime: 1000 * 60 * 5,
  })

  const { data: currentYearData } = useQuery<ActivityDataPoint[]>({
    queryKey: ['heatmap', platform, username.trim(), currentYear],
    queryFn: async () => provider.fetchData(username.trim(), currentYear),
    enabled: selectedYear !== currentYear,
    retry: false,
    staleTime: 1000 * 60 * 5,
  })

  const { data: availableYears } = useQuery<number[]>({
    queryKey: ['heatmap-years', platform, username.trim()],
    queryFn: async () => {
      if (provider.fetchAvailableYears) {
        try {
          const years = await provider.fetchAvailableYears(username.trim())
          if (years.length > 0) {
            return years
          }
        } catch (error) {
          console.warn('Provider year discovery failed, falling back to data inference:', error)
        }
      }

      const allYearsData = await provider.fetchData(username.trim())
      const years = allYearsData.map((point) => new Date(point.date).getFullYear())
      return Array.from(new Set(years)).sort((a, b) => a - b)
    },
    retry: false,
    staleTime: 1000 * 60 * 60, // Cache for 1 hour
  })

  useEffect(() => {
    if (availableYears && availableYears.length > 0) {
      const min = availableYears[0]
      const max = availableYears[availableYears.length - 1]
      setMinYear(min)
      setMaxYear(Math.max(max, currentYear)) // Ensure current year is always selectable
    }
  }, [availableYears, currentYear])

  // Handle year change
  const handleYearChange = (year: number) => {
    setSelectedYear(year)
  }

  // Use data as-is since provider already filters by year
  const filteredData = data || []
  const hasNoData =
    !isError && isSuccess && availableYears && availableYears.length === 0 && username

  const stats = calculateStats(filteredData, selectedYear)
  const streakStats = calculateStats(
    selectedYear === currentYear ? filteredData : currentYearData || [],
    currentYear,
  )

  // Get date range for selected year
  const startDate = new Date(selectedYear, 0, 1)
  const endDate = new Date(selectedYear, 11, 31) // Always show full year

  return (
    <section
      className={[
        'mx-auto w-full max-w-6xl min-w-0 overflow-hidden rounded-2xl border bg-white transition-shadow dark:bg-[#121217]',
        isDragging
          ? 'border-emerald-500/60 shadow-2xl shadow-black/20 ring-1 ring-emerald-500/30 dark:border-emerald-400/50 dark:shadow-black/70'
          : 'border-zinc-200/80 dark:border-white/[0.12]',
      ].join(' ')}
    >
      <div className='flex min-w-0 flex-col gap-5 p-5 sm:p-6'>
        <div className='flex min-w-0 flex-wrap items-center justify-between gap-3'>
          <div className='flex min-w-0 items-center gap-2 select-none'>
            {canReorder && (
              <button
                type='button'
                onPointerDown={onDragStart}
                onKeyDown={onMoveKeyDown}
                aria-label={`Drag to reorder ${platform}. Use arrow keys to move up or down.`}
                title='Drag to reorder'
                className='-ml-1.5 inline-flex h-8 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 active:cursor-grabbing dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-200'
              >
                <GripVertical aria-hidden='true' className='h-4 w-4' />
              </button>
            )}
            <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200/80 bg-zinc-50 text-zinc-700 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200'>
              <PlatformIcon platform={platform} className='h-4 w-4' />
            </span>
            <h2 className='shrink-0 text-base font-semibold tracking-tight text-zinc-950 dark:text-white'>
              {platform}
            </h2>
            <span className='min-w-0 truncate font-mono text-sm text-zinc-500 dark:text-zinc-300'>
              @{username}
            </span>
          </div>

          <div className='flex shrink-0 items-center gap-1'>
            <YearNavigation
              selectedYear={selectedYear}
              minYear={minYear}
              maxYear={maxYear}
              onYearChange={handleYearChange}
            />

            <button
              className='inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors select-none hover:bg-red-500/10 hover:text-red-600 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-red-500/15 dark:hover:text-red-400'
              disabled={deleteEndeavor.isPending}
              onClick={async () => {
                try {
                  await deleteEndeavor.mutateAsync({
                    userId,
                    platformId: platform_id,
                  })
                  refetch()
                } catch (error) {
                  console.error('Failed to delete endeavor:', error)
                }
              }}
              aria-label={`Remove ${platform} connection`}
              title='Remove connection'
            >
              {deleteEndeavor.isPending ? (
                <LoaderCircle aria-hidden='true' className='h-4 w-4 animate-spin' />
              ) : (
                <Trash2 aria-hidden='true' className='h-4 w-4' />
              )}
            </button>
          </div>
        </div>

        {isFetching ? (
          <div className='flex min-h-37.5 items-center justify-center py-8'>
            <div className='inline-flex items-center gap-3 px-4 py-2 text-sm font-medium text-zinc-600 select-none dark:text-zinc-200'>
              <DotmSquare5 ariaLabel='Fetching data' size={28} dotSize={3.5} speed={1.2} bloom />
              <span>Fetching activity...</span>
            </div>
          </div>
        ) : hasNoData ? (
          <div className='border-t border-zinc-200/70 py-10 text-center select-none dark:border-white/[0.1]'>
            <p className='text-sm font-medium text-zinc-700 dark:text-zinc-200'>
              No activity found for <span className='font-mono'>@{username}</span>
            </p>
            <p className='mt-1 text-xs text-zinc-500 dark:text-zinc-400'>
              Try a different username or check if the profile is public.
            </p>
          </div>
        ) : !isError && Array.isArray(filteredData) ? (
          <>
            <dl className='grid grid-cols-2 gap-x-6 gap-y-4 border-y border-zinc-200/70 py-4 select-none sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-zinc-200/70 dark:border-white/[0.1] dark:sm:divide-white/[0.1]'>
              <div className='sm:pr-6'>
                <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                  Contributions
                </dt>
                <dd className='mt-1 font-mono text-xl font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-2xl dark:text-white'>
                  {stats.total.toLocaleString()}
                </dd>
              </div>
              <div className='sm:px-6'>
                <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                  Current streak
                </dt>
                <dd
                  className={[
                    'mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums sm:text-2xl',
                    streakStats.currentStreak > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-zinc-950 dark:text-white',
                  ].join(' ')}
                >
                  {streakStats.currentStreak}{' '}
                  <span className='text-sm font-normal text-zinc-500 dark:text-zinc-300'>
                    {streakStats.currentStreak === 1 ? 'day' : 'days'}
                  </span>
                </dd>
              </div>
              <div className='sm:px-6'>
                <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                  Longest streak
                </dt>
                <dd className='mt-1 font-mono text-xl font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-2xl dark:text-white'>
                  {stats.maxStreak}{' '}
                  <span className='text-sm font-normal text-zinc-500 dark:text-zinc-300'>
                    {stats.maxStreak === 1 ? 'day' : 'days'}
                  </span>
                </dd>
              </div>
              <div className='sm:pl-6'>
                <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                  Consistency
                </dt>
                <dd className='mt-1 font-mono text-xl font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-2xl dark:text-white'>
                  {stats.consistency.toFixed(1)}%
                </dd>
              </div>
            </dl>

            <div className='min-w-0 pt-1'>
              <Grid
                data={filteredData}
                config={{
                  startDate,
                  endDate,
                }}
                selectedDate={clickedCell?.date ?? null}
                onCellClick={(date: string, count: number) => {
                  setClickedCell((prev) => (prev?.date === date ? null : { date, count }))
                }}
              />
            </div>

            {clickedCell && (
              <div className='flex items-center justify-between border-t border-zinc-200/70 pt-3 text-xs select-none dark:border-white/[0.1]'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span className='font-mono font-medium text-zinc-950 dark:text-white'>
                    {(() => {
                      const [y, m, d] = clickedCell.date.split('T')[0].split('-').map(Number)
                      return new Date(y, m - 1, d).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    })()}
                  </span>
                  <span className='text-zinc-300 dark:text-zinc-600'>·</span>
                  <span
                    className={
                      clickedCell.count > 0
                        ? 'font-medium text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-500 dark:text-zinc-300'
                    }
                  >
                    {clickedCell.count} {clickedCell.count === 1 ? 'contribution' : 'contributions'}
                  </span>
                </div>
                <button
                  onClick={() => setClickedCell(null)}
                  className='cursor-pointer text-zinc-500 transition-colors hover:text-zinc-900 focus:outline-none dark:text-zinc-400 dark:hover:text-white'
                >
                  Clear
                </button>
              </div>
            )}
          </>
        ) : null}

        {isError && error && (
          <div className='rounded-xl border border-red-200/80 bg-red-50/70 p-4 select-none dark:border-red-500/20 dark:bg-red-500/10'>
            <div className='flex items-start gap-3'>
              <svg
                className='mt-0.5 h-4 w-4 shrink-0 text-red-500 dark:text-red-400'
                viewBox='0 0 20 20'
                fill='currentColor'
              >
                <path
                  fillRule='evenodd'
                  d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
                  clipRule='evenodd'
                />
              </svg>
              <div>
                <h3 className='text-sm font-medium text-red-700 dark:text-red-300'>
                  Could not load activity
                </h3>
                <p className='mt-1 text-xs text-red-600/90 dark:text-red-400/90'>{error.message}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function calculateStats(data: ActivityDataPoint[], year: number) {
  let total = 0
  let maxSingleDay = 0
  let activeDays = 0

  const getLocalDateString = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const r = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${r}`
  }

  const dateMap = new Map<string, number>()
  data.forEach((p) => {
    const dStr = p.date.split('T')[0]
    dateMap.set(dStr, p.count)
    total += p.count
    if (p.count > maxSingleDay) {
      maxSingleDay = p.count
    }
    if (p.count > 0) activeDays++
  })

  let maxStreak = 0
  let tempStreak = 0

  const start = new Date(year, 0, 1)
  const end = year === new Date().getFullYear() ? new Date() : new Date(year, 11, 31)

  // Loop through dates
  const curr = new Date(start)
  while (curr <= end) {
    const dStr = getLocalDateString(curr)
    const count = dateMap.get(dStr) || 0
    if (count > 0) {
      tempStreak++
      if (tempStreak > maxStreak) {
        maxStreak = tempStreak
      }
    } else {
      tempStreak = 0
    }
    curr.setDate(curr.getDate() + 1)
  }

  let currentStreak = 0
  if (year === new Date().getFullYear()) {
    const checkDate = new Date()
    const todayStr = getLocalDateString(checkDate)
    const todayCount = dateMap.get(todayStr) || 0

    if (todayCount === 0) {
      checkDate.setDate(checkDate.getDate() - 1)
    }

    while (checkDate >= start) {
      const dStr = getLocalDateString(checkDate)
      const count = dateMap.get(dStr) || 0
      if (count > 0) {
        currentStreak++
        checkDate.setDate(checkDate.getDate() - 1)
      } else {
        break
      }
    }
  }

  const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
  const consistency = totalDays > 0 ? (activeDays / totalDays) * 100 : 0

  return {
    total,
    maxStreak,
    currentStreak,
    consistency,
    maxSingleDay,
  }
}
