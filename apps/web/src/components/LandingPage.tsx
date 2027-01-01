import { SignInButton } from '@clerk/clerk-react'
import { ArrowRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { PlatformIcon } from '@/components/PlatformIcon'
import { ThemeToggle } from '@/components/ThemeToggle'
import { getPlatformPalette } from '@/lib/heatmap-colors'
import { useTheme } from '@/providers/ThemeProvider'

const AUTO_SWITCH_MS = 4000

type DemoPlatform = {
  id: 'github' | 'leetcode' | 'codeforces'
  name: string
  handle: string
  contributions: string
  currentStreak: number
  longestStreak: number
  consistency: string
  seed: number
}

const DEMO_PLATFORMS: DemoPlatform[] = [
  {
    id: 'github',
    name: 'GitHub',
    handle: 'alexdev',
    contributions: '482',
    currentStreak: 14,
    longestStreak: 27,
    consistency: '64.2%',
    seed: 17,
  },
  {
    id: 'leetcode',
    name: 'LeetCode',
    handle: 'alex_lc',
    contributions: '236',
    currentStreak: 9,
    longestStreak: 18,
    consistency: '48.5%',
    seed: 43,
  },
  {
    id: 'codeforces',
    name: 'Codeforces',
    handle: 'alex_cf',
    contributions: '164',
    currentStreak: 5,
    longestStreak: 12,
    consistency: '36.8%',
    seed: 71,
  },
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKS = 28

function generatePreviewGrid(seed: number): number[][] {
  const weeks: number[][] = []
  let state = seed
  for (let w = 0; w < WEEKS; w++) {
    const col: number[] = []
    for (let d = 0; d < 7; d++) {
      state = (state * 1664525 + 1013904223) % 4294967296
      const r = state / 4294967296
      // Create realistic streaks near the right edge
      const recencyBoost = w > WEEKS - 5 ? 0.18 : 0
      const v = r + recencyBoost
      if (v < 0.48) col.push(0)
      else if (v < 0.66) col.push(1)
      else if (v < 0.82) col.push(2)
      else if (v < 0.93) col.push(3)
      else col.push(4)
    }
    weeks.push(col)
  }
  return weeks
}

export function LandingPage() {
  const { resolvedTheme } = useTheme()
  const [activeIndex, setActiveIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const elapsedRef = useRef(0)
  const [hoveredLevel, setHoveredLevel] = useState<{ week: number; day: number; level: number } | null>(
    null,
  )

  const activePlatform = DEMO_PLATFORMS[activeIndex] ?? DEMO_PLATFORMS[0]
  const activePalette = getPlatformPalette(activePlatform.name, true)
  const colors = resolvedTheme === 'dark' ? activePalette.dark : activePalette.light

  const grid = useMemo(() => generatePreviewGrid(activePlatform.seed), [activePlatform.seed])

  useEffect(() => {
    if (isPaused) return

    let frameId = 0
    let lastTime = performance.now()

    const tick = (now: number) => {
      const delta = now - lastTime
      lastTime = now
      elapsedRef.current += delta

      if (elapsedRef.current >= AUTO_SWITCH_MS) {
        elapsedRef.current = 0
        setActiveIndex((prev) => (prev + 1) % DEMO_PLATFORMS.length)
        setHoveredLevel(null)
        setProgress(0)
        return
      }

      setProgress(elapsedRef.current / AUTO_SWITCH_MS)
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [activeIndex, isPaused])

  const handleSelectPlatform = (index: number) => {
    elapsedRef.current = 0
    setActiveIndex(index)
    setProgress(0)
    setHoveredLevel(null)
  }

  return (
    <div className='flex min-h-screen min-w-0 flex-col bg-[#f7f7f8] font-sans text-zinc-950 transition-colors dark:bg-[#09090b] dark:text-zinc-50'>
      <header className='sticky top-0 z-40 border-b border-zinc-200/80 bg-[#f7f7f8]/85 backdrop-blur-md transition-colors select-none dark:border-white/[0.1] dark:bg-[#09090b]/90'>
        <div className='mx-auto flex w-full max-w-6xl min-w-0 items-center justify-between px-4 py-3 sm:px-6 lg:px-8'>
          <a className='flex min-w-0 items-center gap-2.5 text-base tracking-tight text-zinc-950 sm:text-lg dark:text-white'>
            <img src='/brand/heatmap-logo.png' alt='' className='size-7 shrink-0 rounded-md' />
            <span className='truncate font-semibold'>HeatMap</span>
          </a>

          <div className='flex shrink-0 items-center gap-2.5 sm:gap-3'>
            <ThemeToggle />
            <SignInButton mode='modal'>
              <button className='inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200/90 bg-white px-3.5 text-sm font-medium text-zinc-900 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none dark:border-white/[0.14] dark:bg-[#18181e] dark:text-white dark:hover:border-white/[0.24] dark:hover:bg-[#22222a]'>
                Sign in
              </button>
            </SignInButton>
          </div>
        </div>
      </header>

      <main className='mx-auto flex w-full max-w-6xl grow items-center px-4 py-12 sm:px-6 sm:py-16 lg:px-8'>
        <div className='grid w-full min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-12'>
          {/* Left column: Hero copy */}
          <section className='min-w-0'>
            <h1 className='max-w-xl text-4xl leading-[1.06] font-bold tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.35rem] dark:text-white'>
              One heatmap for every coding grind.
            </h1>

            <p className='mt-5 max-w-lg text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-300'>
              Track GitHub, LeetCode, and Codeforces in one focused dashboard. Switch years, keep
              your streaks visible, and arrange your boards without bouncing between tabs.
            </p>

            <div className='mt-8 flex flex-wrap items-center gap-3'>
              <SignInButton mode='modal'>
                <button className='inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 focus:outline-none dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'>
                  <span>Start tracking</span>
                  <ArrowRight aria-hidden='true' className='h-4 w-4' />
                </button>
              </SignInButton>
            </div>
          </section>

          {/* Right column: Interactive dashboard preview */}
          <section aria-label='Interactive dashboard preview' className='min-w-0'>
            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              className='overflow-hidden rounded-2xl border border-zinc-200/80 bg-white transition-colors dark:border-white/[0.12] dark:bg-[#121217]'
            >
              {/* Platform switcher bar */}
              <div className='flex items-center justify-between gap-2 border-b border-zinc-200/70 px-4 py-3 sm:px-5 dark:border-white/[0.08]'>
                <div className='flex items-center gap-1' role='tablist' aria-label='Preview platform'>
                  {DEMO_PLATFORMS.map((platform, index) => {
                    const isActive = index === activeIndex
                    return (
                      <button
                        key={platform.id}
                        type='button'
                        role='tab'
                        aria-selected={isActive}
                        onClick={() => handleSelectPlatform(index)}
                        className={[
                          'relative inline-flex h-8 cursor-pointer items-center gap-1.5 overflow-hidden rounded-lg px-2.5 text-xs font-medium transition-colors focus:outline-none',
                          isActive
                            ? 'bg-zinc-100 text-zinc-950 dark:bg-white/[0.1] dark:text-white'
                            : 'text-zinc-500 hover:bg-zinc-100/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200',
                        ].join(' ')}
                      >
                        <PlatformIcon platform={platform.name} className='h-3.5 w-3.5' />
                        <span>{platform.name}</span>
                        {isActive && (
                          <span
                            aria-hidden='true'
                            className='pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left'
                            style={{
                              backgroundColor: activePalette.swatch,
                              transform: `scaleX(${progress})`,
                            }}
                          />
                        )}
                      </button>
                    )
                  })}
                </div>
                <span className='hidden font-mono text-xs text-zinc-400 sm:inline dark:text-zinc-400'>
                  {new Date().getFullYear()}
                </span>
              </div>

              <div className='flex flex-col gap-5 p-5 sm:p-6'>
                {/* Card identity */}
                <div className='flex items-center justify-between gap-3 select-none'>
                  <div className='flex min-w-0 items-center gap-2.5'>
                    <span className='flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200/80 bg-zinc-50 text-zinc-700 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200'>
                      <PlatformIcon platform={activePlatform.name} className='h-4 w-4' />
                    </span>
                    <span className='text-base font-semibold tracking-tight text-zinc-950 dark:text-white'>
                      {activePlatform.name}
                    </span>
                    <span className='truncate font-mono text-sm text-zinc-500 dark:text-zinc-300'>
                      @{activePlatform.handle}
                    </span>
                  </div>
                </div>

                {/* Borderless 4-column stat strip */}
                <dl className='grid grid-cols-2 gap-x-5 gap-y-4 border-y border-zinc-200/70 py-4 select-none sm:grid-cols-4 sm:gap-x-0 sm:gap-y-0 sm:divide-x sm:divide-zinc-200/70 dark:border-white/[0.1] dark:sm:divide-white/[0.1]'>
                  <div className='sm:pr-4'>
                    <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                      Contributions
                    </dt>
                    <dd className='mt-1 font-mono text-lg font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-xl dark:text-white'>
                      {activePlatform.contributions}
                    </dd>
                  </div>
                  <div className='sm:px-4'>
                    <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                      Current streak
                    </dt>
                    <dd className='mt-1 font-mono text-lg font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-xl dark:text-white'>
                      {activePlatform.currentStreak}{' '}
                      <span className='text-xs font-normal text-zinc-500 dark:text-zinc-300'>
                        days
                      </span>
                    </dd>
                  </div>
                  <div className='sm:px-4'>
                    <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                      Longest streak
                    </dt>
                    <dd className='mt-1 font-mono text-lg font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-xl dark:text-white'>
                      {activePlatform.longestStreak}{' '}
                      <span className='text-xs font-normal text-zinc-500 dark:text-zinc-300'>
                        days
                      </span>
                    </dd>
                  </div>
                  <div className='sm:pl-4'>
                    <dt className='text-xs font-medium text-zinc-500 dark:text-zinc-300'>
                      Consistency
                    </dt>
                    <dd className='mt-1 font-mono text-lg font-semibold tracking-tight text-zinc-950 tabular-nums sm:text-xl dark:text-white'>
                      {activePlatform.consistency}
                    </dd>
                  </div>
                </dl>

                {/* Live miniature heatmap grid */}
                <div className='flex flex-col gap-2.5 select-none'>
                  <div
                    className='grid gap-[3px]'
                    style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
                  >
                    {MONTHS.slice(6).map((month, idx) => (
                      <span
                        key={month}
                        className='text-[11px] font-medium text-zinc-500 dark:text-zinc-300'
                        style={{ gridColumnStart: idx * 4 + 1, gridRowStart: 1 }}
                      >
                        {month}
                      </span>
                    ))}
                  </div>

                  <div
                    className='grid gap-[3px]'
                    style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}
                    onMouseLeave={() => setHoveredLevel(null)}
                  >
                    {grid.map((week, wIdx) => (
                      <div key={wIdx} className='grid grid-rows-7 gap-[3px]'>
                        {week.map((level, dIdx) => (
                          <button
                            key={`${wIdx}-${dIdx}`}
                            type='button'
                            onMouseEnter={() => setHoveredLevel({ week: wIdx, day: dIdx, level })}
                            onClick={() => setHoveredLevel({ week: wIdx, day: dIdx, level })}
                            aria-label={`${level * 2} contributions`}
                            className='aspect-square w-full cursor-pointer rounded-[2px] transition-shadow hover:ring-1 hover:ring-zinc-900/60 focus:outline-none dark:hover:ring-white/80'
                            style={{ backgroundColor: colors[level] }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>

                  <div className='flex items-center justify-between pt-1 text-[11px] text-zinc-500 dark:text-zinc-400'>
                    <span className='font-mono'>
                      {hoveredLevel
                        ? `${hoveredLevel.level === 0 ? 'No' : hoveredLevel.level * 2} contributions`
                        : 'Hover or tap any cell'}
                    </span>
                    <div className='flex items-center gap-1.5'>
                      <span>Less</span>
                      <div className='flex items-center gap-[3px]' aria-hidden='true'>
                        {colors.map((color, idx) => (
                          <span
                            key={idx}
                            className='h-2.5 w-2.5 rounded-[2px]'
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                      <span>More</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
