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
    <div className='inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-100 px-2 py-1 select-none dark:border-gray-700 dark:bg-gray-900'>
      <button
        onClick={() => onYearChange(selectedYear - 1)}
        disabled={!canGoBack}
        className={`rounded p-1 transition-colors ${
          canGoBack
            ? 'cursor-pointer text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
            : 'cursor-not-allowed text-zinc-300 dark:text-gray-600'
        }`}
        aria-label='Previous year'
      >
        <svg className='h-4 w-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M15 19l-7-7 7-7' />
        </svg>
      </button>

      <div className='min-w-max px-2 text-sm font-semibold text-zinc-950 dark:text-white'>
        {selectedYear}
      </div>

      <button
        onClick={() => onYearChange(selectedYear + 1)}
        disabled={!canGoForward}
        className={`rounded p-1 transition-colors ${
          canGoForward
            ? 'cursor-pointer text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white'
            : 'cursor-not-allowed text-zinc-300 dark:text-gray-600'
        }`}
        aria-label='Next year'
      >
        <svg className='h-4 w-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M9 5l7 7-7 7' />
        </svg>
      </button>
    </div>
  )
}
