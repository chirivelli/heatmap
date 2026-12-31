import { UserButton } from '@clerk/clerk-react'

import { ThemeToggle } from '@/components/ThemeToggle'

export function NavBar() {
  return (
    <header className='sticky top-0 z-40 border-b border-zinc-200/80 bg-[#f7f7f8]/85 backdrop-blur-md transition-colors select-none dark:border-white/[0.1] dark:bg-[#09090b]/90'>
      <div className='mx-auto flex w-full max-w-6xl min-w-0 items-center justify-between px-4 py-3 sm:px-6 lg:px-8'>
        <div className='min-w-0'>
          <a className='flex min-w-0 items-center gap-2.5 text-base tracking-tight text-zinc-950 transition-colors hover:text-zinc-700 sm:text-lg dark:text-zinc-50 dark:hover:text-zinc-300'>
            <img src='/brand/heatmap-logo.png' alt='' className='size-7 shrink-0 rounded-md' />
            <span className='truncate font-semibold'>HeatMap</span>
          </a>
        </div>

        <div className='flex shrink-0 items-center gap-2.5 sm:gap-3'>
          <ThemeToggle />
          <UserButton />
        </div>
      </div>
    </header>
  )
}
