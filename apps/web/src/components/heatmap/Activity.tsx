import { useQuery } from '@tanstack/react-query'
import { LoaderCircle, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import type { ActivityDataPoint } from '@/providers/heatmap.types'

import { useDeleteEndeavor } from '@/api/endeavors'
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
}

export function Activity({ userId, username, platform, platform_id, refetch }: HeatMapProps) {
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
    <div className='mx-auto w-full max-w-6xl min-w-0 overflow-hidden border border-zinc-200 bg-white shadow-xs transition-colors dark:border-gray-900 dark:bg-black dark:shadow-none'>
      <div className='flex min-w-0 flex-col gap-4 p-4 sm:p-6'>
        <div className='flex min-w-0 flex-col items-start gap-3 md:flex-row md:items-center md:justify-between'>
          <div className='flex max-w-full flex-wrap items-center gap-2'>
            <div className='inline-flex max-w-full items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1.5 select-none dark:border-gray-700 dark:bg-gray-900'>
              <span className='shrink-0 text-sm font-medium text-zinc-950 dark:text-white'>
                {platform}
              </span>
              <span className='text-xs text-zinc-400 dark:text-gray-500'>/</span>
              <span className='min-w-0 truncate text-sm font-medium text-zinc-600 dark:text-gray-300'>
                {username}
              </span>
            </div>
            <div className='inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1.5 select-none dark:border-gray-700 dark:bg-gray-900'>
              <span className='text-xs font-medium text-zinc-600 dark:text-gray-300'>
                Current streak
              </span>
              <span className='text-xs text-zinc-400 dark:text-gray-500'>/</span>
              <span className='text-sm font-semibold text-emerald-600 dark:text-emerald-400'>
                {streakStats.currentStreak} {streakStats.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div className='flex max-w-full flex-wrap items-center gap-2'>
            <YearNavigation
              selectedYear={selectedYear}
              minYear={minYear}
              maxYear={maxYear}
              onYearChange={handleYearChange}
            />

            <button
              className='inline-flex h-9 w-25 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-sm font-medium text-red-600 transition-colors select-none hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400 dark:border-red-900 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900 dark:hover:text-red-300 dark:disabled:border-gray-800 dark:disabled:bg-gray-950 dark:disabled:text-gray-600'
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
              aria-label='Delete this endeavor'
            >
              {deleteEndeavor.isPending ? (
                <LoaderCircle aria-hidden='true' className='h-4 w-4 animate-spin' />
              ) : (
                <Trash2 aria-hidden='true' className='h-4 w-4' />
              )}
              <span>Delete</span>
            </button>
          </div>
        </div>

        {isFetching ? (
          <div className='flex min-h-37.5 items-center justify-center py-8'>
            <div className='inline-flex items-center gap-3 px-4 py-2 font-semibold text-zinc-900 select-none dark:text-white'>
              <DotmSquare5 ariaLabel='Fetching data' size={32} dotSize={4} speed={1.2} bloom />
              Fetching data ...
            </div>
          </div>
        ) : hasNoData ? (
          <div className='border border-zinc-200 bg-zinc-50 p-8 text-center select-none dark:border-gray-900 dark:bg-black'>
            <div className='text-zinc-500 dark:text-gray-400'>
              <p className='text-lg'>No data found for "{username}"</p>
              <p className='mt-2 text-sm'>Try a different username or platform</p>
            </div>
          </div>
        ) : !isError && Array.isArray(filteredData) ? (
          <>
            <div className='mb-4 grid grid-cols-2 gap-3 select-none sm:grid-cols-3'>
              <div className='rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 backdrop-blur-md transition-colors hover:border-zinc-300 dark:border-gray-950 dark:bg-gray-950/40 dark:hover:border-gray-800/80'>
                <div className='text-[10px] font-bold tracking-wider text-zinc-500 uppercase dark:text-gray-500'>
                  Total contributions
                </div>
                <div className='mt-1 text-2xl font-black text-zinc-950 dark:text-white'>
                  {stats.total}
                </div>
              </div>
              <div className='rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 backdrop-blur-md transition-colors hover:border-zinc-300 dark:border-gray-950 dark:bg-gray-950/40 dark:hover:border-gray-800/80'>
                <div className='text-[10px] font-bold tracking-wider text-zinc-500 uppercase dark:text-gray-500'>
                  Longest Streak
                </div>
                <div className='mt-1 text-2xl font-black text-amber-600 dark:text-amber-500'>
                  {stats.maxStreak} {stats.maxStreak === 1 ? 'day' : 'days'}
                </div>
              </div>
              <div className='rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 backdrop-blur-md transition-colors hover:border-zinc-300 dark:border-gray-950 dark:bg-gray-950/40 dark:hover:border-gray-800/80'>
                <div className='text-[10px] font-bold tracking-wider text-zinc-500 uppercase dark:text-gray-500'>
                  Consistency
                </div>
                <div className='mt-1 text-2xl font-black text-blue-600 dark:text-blue-400'>
                  {stats.consistency.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className='overflow-x-auto overflow-y-visible'>
              <div className='min-w-max'>
                <Grid
                  data={filteredData}
                  config={{
                    startDate,
                    endDate,
                  }}
                  onCellClick={(date: string, count: number) => {
                    setClickedCell({ date, count })
                  }}
                />
              </div>
            </div>

            {clickedCell && (
              <div className='mt-4 flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm select-none dark:border-gray-900 dark:bg-gray-950/20'>
                <div className='flex flex-wrap items-center gap-2'>
                  <span className='text-zinc-500 dark:text-gray-500'>Selected Date:</span>
                  <span className='font-semibold text-zinc-950 dark:text-white'>
                    {new Date(clickedCell.date).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                  <span className='hidden text-zinc-300 sm:inline dark:text-gray-700'>•</span>
                  <span className='text-zinc-500 dark:text-gray-500'>Activity:</span>
                  <span
                    className={`font-semibold ${
                      clickedCell.count > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-500 dark:text-gray-400'
                    }`}
                  >
                    {clickedCell.count} {clickedCell.count === 1 ? 'contribution' : 'contributions'}
                  </span>
                </div>
                <button
                  onClick={() => setClickedCell(null)}
                  className='text-xs text-zinc-500 transition-colors hover:text-zinc-900 focus:outline-none dark:text-gray-500 dark:hover:text-gray-300'
                >
                  Clear
                </button>
              </div>
            )}
          </>
        ) : null}

        {isError && error && (
          <div className='border border-red-200 bg-red-50 p-4 select-none dark:border-red-900 dark:bg-red-950'>
            <div className='flex'>
              <div className='shrink-0'>
                <svg className='h-5 w-5 text-red-500' viewBox='0 0 20 20' fill='currentColor'>
                  <path
                    fillRule='evenodd'
                    d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
                    clipRule='evenodd'
                  />
                </svg>
              </div>
              <div className='ml-3'>
                <h3 className='text-sm font-medium text-red-700 dark:text-red-400'>Error</h3>
                <div className='mt-2 text-sm text-red-600 dark:text-red-300'>{error.message}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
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
