import { Monitor, Moon, Sun } from 'lucide-react'

import { useTheme, type Theme } from '@/providers/ThemeProvider'

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Moon }[] = [
  { value: 'dark', label: 'Dark theme', icon: Moon },
  { value: 'light', label: 'Light theme', icon: Sun },
  { value: 'system', label: 'System theme', icon: Monitor },
]

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const selectedIndex = Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === theme),
  )

  return (
    <div
      className='relative inline-flex h-9 items-center gap-1 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 p-1 select-none dark:border-gray-800 dark:bg-black'
      aria-label='Theme'
      role='radiogroup'
    >
      <div
        className='pointer-events-none absolute top-1 h-[calc(100%-0.5rem)] rounded-md border border-zinc-300 bg-white shadow-xs transition-[left] duration-300 ease-out dark:border-gray-600 dark:bg-gray-800 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
        style={{
          left: `calc(0.25rem + ${selectedIndex} * ((100% - 0.5rem) / ${THEME_OPTIONS.length}))`,
          width: `calc((100% - 0.5rem) / ${THEME_OPTIONS.length})`,
        }}
      />

      {THEME_OPTIONS.map((option) => {
        const Icon = option.icon
        const isSelected = theme === option.value

        return (
          <button
            key={option.value}
            type='button'
            role='radio'
            aria-checked={isSelected}
            aria-label={option.label}
            title={option.label}
            onClick={() => setTheme(option.value)}
            className={[
              'relative z-10 inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-md transition-colors focus:outline-none',
              isSelected
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-gray-500 dark:hover:text-gray-200',
            ].join(' ')}
          >
            <Icon aria-hidden='true' className='h-3.5 w-3.5' />
          </button>
        )
      })}
    </div>
  )
}
