import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { ActivityDataPoint, HeatmapConfig } from '@/providers/heatmap.types'

import { useTheme } from '@/providers/ThemeProvider'

const DARK_COLORS = ['#23232a', '#0e4429', '#006d32', '#26a641', '#39d353']
const LIGHT_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']

const WEEKDAY_LABELS: { row: number; label: string }[] = [
  { row: 1, label: 'Mon' },
  { row: 3, label: 'Wed' },
  { row: 5, label: 'Fri' },
]

function toLocalDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseLocalDate(dateString: string): Date {
  const [y, m, d] = dateString.split('T')[0].split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatTooltipDate(dateString: string): string {
  return parseLocalDate(dateString).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function Grid({
  data,
  config = {},
  selectedDate,
  onCellClick,
}: {
  data: ActivityDataPoint[]
  config?: Partial<HeatmapConfig>
  selectedDate?: string | null
  onCellClick?: (date: string, count: number) => void
}) {
  const { resolvedTheme } = useTheme()
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [hoveredCell, setHoveredCell] = useState<{
    date: string
    count: number
    left: number
    top: number
  } | null>(null)

  const startDate = config.startDate ?? new Date(new Date().getFullYear(), 0, 1)
  const endDate = config.endDate ?? new Date()
  const colors = config.colors ?? (resolvedTheme === 'dark' ? DARK_COLORS : LIGHT_COLORS)

  const startKey = toLocalDateString(startDate)
  const endKey = toLocalDateString(endDate)

  const dataMap = useMemo(() => {
    const map = new Map<string, number>()
    data.forEach((point) => {
      map.set(point.date.split('T')[0], point.count)
    })
    return map
  }, [data])

  const { weeks, monthLabels } = useMemo(() => {
    const start = parseLocalDate(startKey)
    const end = parseLocalDate(endKey)

    const builtWeeks: (string | null)[][] = []
    let currentWeek: (string | null)[] = Array.from({ length: start.getDay() }, () => null)

    const cursor = new Date(start)
    while (cursor <= end) {
      if (currentWeek.length === 7) {
        builtWeeks.push(currentWeek)
        currentWeek = []
      }
      currentWeek.push(toLocalDateString(cursor))
      cursor.setDate(cursor.getDate() + 1)
    }

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null)
      }
      builtWeeks.push(currentWeek)
    }

    // Place each month label above the first week containing a day of that month
    const labels: { weekIndex: number; label: string }[] = []
    let lastMonth = -1
    builtWeeks.forEach((week, weekIndex) => {
      const firstValidDate = week.find((d): d is string => d !== null)
      if (!firstValidDate) return

      // Check if the 1st of a new month falls in this week
      const firstOfMonth = week.find((d) => d !== null && d.endsWith('-01'))
      const referenceDate = firstOfMonth ? parseLocalDate(firstOfMonth) : parseLocalDate(firstValidDate)
      const month = referenceDate.getMonth()

      if (month !== lastMonth) {
        // Avoid colliding with the previous label if it was placed in the immediately preceding column
        const prev = labels[labels.length - 1]
        if (!prev || weekIndex - prev.weekIndex >= 2) {
          labels.push({
            weekIndex,
            label: referenceDate.toLocaleDateString('en-US', { month: 'short' }),
          })
          lastMonth = month
        }
      }
    })

    return { weeks: builtWeeks, monthLabels: labels }
  }, [startKey, endKey])

  // On mobile (when horizontally scrollable), auto-scroll to the latest month for the current year
  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return

    const isCurrentYear = parseLocalDate(endKey).getFullYear() === new Date().getFullYear()
    if (el.scrollWidth > el.clientWidth) {
      el.scrollLeft = isCurrentYear ? el.scrollWidth - el.clientWidth : 0
    }
  }, [startKey, endKey, weeks.length])

  const getColor = (count: number): string => {
    if (count === 0) return colors[0]
    if (count <= 1) return colors[1]
    if (count <= 3) return colors[2]
    if (count <= 6) return colors[3]
    return colors[4]
  }

  const handlePointerEnter = (
    event: React.PointerEvent<HTMLButtonElement>,
    date: string,
    count: number,
  ) => {
    if (event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    setHoveredCell({
      date,
      count,
      left: rect.left + rect.width / 2,
      top: rect.top - 8,
    })
  }

  const weekCount = weeks.length

  return (
    <div className='flex w-full min-w-0 flex-col gap-3 select-none'>
      {hoveredCell
        ? createPortal(
            <div
              className='pointer-events-none fixed z-50 flex min-w-28 -translate-x-1/2 -translate-y-full flex-col items-center rounded-lg border border-zinc-200/90 bg-white px-3 py-2 text-center text-zinc-500 shadow-lg select-none dark:border-white/[0.15] dark:bg-[#1c1c22] dark:text-zinc-300'
              style={{ left: hoveredCell.left, top: hoveredCell.top }}
            >
              <div className='font-mono text-sm font-semibold text-zinc-950 tabular-nums dark:text-white'>
                {hoveredCell.count}
              </div>
              <div className='text-[11px]'>
                {hoveredCell.count === 1 ? 'contribution' : 'contributions'}
              </div>
              <div className='mt-0.5 font-mono text-[11px] text-zinc-400 dark:text-zinc-400'>
                {formatTooltipDate(hoveredCell.date)}
              </div>
            </div>,
            document.body,
          )
        : null}

      <div
        ref={scrollContainerRef}
        className='relative w-full overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
      >
        <div className='flex min-w-[700px] items-stretch gap-2 md:min-w-0 md:w-full'>
          {/* Sticky weekday labels column */}
          <div className='sticky left-0 z-10 flex shrink-0 flex-col bg-white pr-1.5 dark:bg-[#121217]'>
            {/* Spacer matching month label row */}
            <div className='mb-1.5 h-4 shrink-0' aria-hidden='true' />
            <div className='grid flex-1 grid-rows-7 gap-[3px]'>
              {Array.from({ length: 7 }, (_, rowIndex) => {
                const entry = WEEKDAY_LABELS.find((item) => item.row === rowIndex)
                return (
                  <div
                    key={rowIndex}
                    className='flex items-center text-[10px] leading-none font-medium text-zinc-400 md:text-[11px] dark:text-zinc-400'
                  >
                    {entry?.label ?? ''}
                  </div>
                )
              })}
            </div>
          </div>

          {/* 53-week calendar grid */}
          <div className='flex min-w-0 flex-1 flex-col'>
            {/* Month labels aligned to week columns */}
            <div
              className='relative mb-1.5 grid h-4 gap-[3px]'
              style={{
                gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
              }}
            >
              {monthLabels.map((item) => (
                <span
                  key={`${item.label}-${item.weekIndex}`}
                  className='overflow-visible text-[11px] leading-4 font-medium whitespace-nowrap text-zinc-500 dark:text-zinc-300'
                  style={{
                    gridColumnStart: item.weekIndex + 1,
                    gridRowStart: 1,
                  }}
                >
                  {item.label}
                </span>
              ))}
            </div>

            {/* Cells */}
            <div
              className='grid gap-[3px]'
              style={{
                gridTemplateColumns: `repeat(${weekCount}, minmax(0, 1fr))`,
              }}
            >
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className='grid grid-rows-7 gap-[3px]'>
                  {week.map((date, dayIndex) => {
                    if (date === null) {
                      return (
                        <div
                          key={`empty-${weekIndex}-${dayIndex}`}
                          className='aspect-square w-full'
                          aria-hidden='true'
                        />
                      )
                    }

                    const count = dataMap.get(date) || 0
                    const color = getColor(count)
                    const isSelected = selectedDate === date

                    return (
                      <button
                        key={date}
                        type='button'
                        className={[
                          'aspect-square w-full cursor-pointer rounded-[2px] transition-shadow focus:outline-none',
                          isSelected
                            ? 'ring-2 ring-zinc-900 ring-offset-1 ring-offset-white dark:ring-white dark:ring-offset-[#121217]'
                            : 'hover:ring-1 hover:ring-zinc-900/60 dark:hover:ring-white/80',
                        ].join(' ')}
                        style={{ backgroundColor: color }}
                        onPointerEnter={(event) => handlePointerEnter(event, date, count)}
                        onPointerLeave={() => setHoveredCell(null)}
                        onClick={() => onCellClick?.(date, count)}
                        aria-label={`${formatTooltipDate(date)}: ${count} ${count === 1 ? 'contribution' : 'contributions'}`}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Intensity legend (stays fixed outside horizontal scroll) */}
      <div className='flex items-center justify-end gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400'>
        <span>Less</span>
        <div className='flex items-center gap-[3px]' aria-hidden='true'>
          {colors.map((color, index) => (
            <span
              key={index}
              className='h-2.5 w-2.5 rounded-[2px]'
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <span>More</span>
      </div>
    </div>
  )
}
