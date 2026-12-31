type YearNavigationProps = {
  selectedYear: number
  minYear: number
  maxYear: number
  onYearChange: (year: number) => void
}

export function YearNavigation({
  selectedYear,
  minYear,
  maxYear,
  onYearChange,
}: YearNavigationProps) {
  const canGoBack = selectedYear > minYear
  const canGoForward = selectedYear < maxYear

  return (
    <div className='inline-flex items-center gap-0.5 select-none'>
      <button
        onClick={() => onYearChange(selectedYear - 1)}
        disabled={!canGoBack}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus:outline-none ${
          canGoBack
            ? 'cursor-pointer text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
            : 'cursor-not-allowed text-zinc-300 dark:text-zinc-600'
        }`}
        aria-label='Previous year'
      >
        <svg className='h-4 w-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1.75} d='M15 19l-7-7 7-7' />
        </svg>
      </button>

      <span className='min-w-12 text-center font-mono text-sm font-medium text-zinc-900 tabular-nums dark:text-white'>
        {selectedYear}
      </span>

      <button
        onClick={() => onYearChange(selectedYear + 1)}
        disabled={!canGoForward}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors focus:outline-none ${
          canGoForward
            ? 'cursor-pointer text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.08] dark:hover:text-white'
            : 'cursor-not-allowed text-zinc-300 dark:text-zinc-600'
        }`}
        aria-label='Next year'
      >
        <svg className='h-4 w-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1.75} d='M9 5l7 7-7 7' />
        </svg>
      </button>
    </div>
  )
}
