import { UserButton } from '@clerk/clerk-react'
import { Link, useRouterState } from '@tanstack/react-router'

import { ThemeToggle } from '@/components/ThemeToggle'

const NAV_ITEMS = [
  { to: '/' as const, label: 'Heatmaps' },
  { to: '/settings' as const, label: 'Settings' },
]

export function NavBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (
    <header className='sticky top-0 z-40 border-b border-zinc-200/80 bg-[#f7f7f8]/85 backdrop-blur-md transition-colors select-none dark:border-white/[0.1] dark:bg-[#09090b]/90'>
      <div className='mx-auto flex h-14 w-full max-w-6xl min-w-0 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8'>
        <div className='flex h-full min-w-0 items-center gap-3 sm:gap-4'>
          <Link
            to='/'
            aria-label='HeatMap'
            title='HeatMap'
            className='flex shrink-0 items-center rounded-md transition-opacity hover:opacity-80 focus:outline-none'
          >
            <img src='/brand/heatmap-logo.png' alt='' className='size-7 shrink-0 rounded-md' />
          </Link>

          <span
            aria-hidden='true'
            className='h-4 w-px shrink-0 bg-zinc-200 dark:bg-white/[0.12]'
          />

          <nav aria-label='Main navigation' className='flex h-full items-center gap-1'>
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.to === '/' ? pathname === '/' : pathname.startsWith(item.to)

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'relative inline-flex h-full items-center px-2.5 text-sm font-medium transition-colors focus:outline-none',
                    isActive
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white',
                  ].join(' ')}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden='true'
                      className='absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400'
                    />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className='flex shrink-0 items-center gap-2.5'>
          <ThemeToggle />
          <UserButton />
        </div>
      </div>
    </header>
  )
}
