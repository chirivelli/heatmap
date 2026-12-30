import { UserButton } from '@clerk/clerk-react'

import { ThemeToggle } from '@/components/ThemeToggle'

export function NavBar() {
  return (
    <div className='flex min-w-0 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur-sm transition-colors select-none sm:px-6 sm:py-4 dark:border-gray-900 dark:bg-black'>
      <div className='min-w-0'>
        <a className='flex min-w-0 items-center gap-2 text-lg text-zinc-950 transition-colors hover:text-zinc-700 sm:text-xl dark:text-white dark:hover:text-gray-300'>
          <img src='/brand/heatmap-logo.png' alt='' className='size-7 shrink-0 rounded-md' />
          <span className='truncate font-bold'>HeatMap</span>
        </a>
      </div>

      <div className='flex shrink-0 items-center gap-3'>
        <ThemeToggle />
        <UserButton />
      </div>
    </div>
  )
}
