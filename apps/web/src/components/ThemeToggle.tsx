import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useTheme, type Theme } from '@/providers/ThemeProvider'

const THEME_OPTIONS: { value: Theme; label: string; icon: typeof Moon }[] = [
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'system', label: 'System', icon: Monitor },
]

const SIDE_OFFSET = 6
const COLLISION_PADDING = 8

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const currentIndex = Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === theme),
  )
  const currentOption = THEME_OPTIONS[currentIndex]
  const nextOption = THEME_OPTIONS[(currentIndex + 1) % THEME_OPTIONS.length]
  const Icon = currentOption.icon

  return (
    <button
      type='button'
      onClick={() => setTheme(nextOption.value)}
      aria-label={`Theme: ${currentOption.label}. Switch to ${nextOption.label}.`}
      title={`Theme: ${currentOption.label} (click for ${nextOption.label})`}
      className='inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200/90 bg-white text-zinc-600 transition-colors select-none hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus:outline-none dark:border-white/[0.14] dark:bg-[#18181e] dark:text-zinc-300 dark:hover:border-white/[0.24] dark:hover:bg-[#22222a] dark:hover:text-white'
    >
      <Icon aria-hidden='true' className='h-4 w-4 shrink-0' />
    </button>
  )
}

export function ThemeDropdown() {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [position, setPosition] = useState<{
    top: number
    left: number
    minWidth: number
    side: 'top' | 'bottom'
  } | null>(null)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)

  const currentIndex = Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === theme),
  )
  const currentOption = THEME_OPTIONS[currentIndex]
  const CurrentIcon = currentOption.icon

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    const menu = menuRef.current
    if (!trigger || !menu) return

    const triggerRect = trigger.getBoundingClientRect()
    const menuRect = menu.getBoundingClientRect()
    const menuWidth = Math.max(menuRect.width, triggerRect.width)
    const menuHeight = menuRect.height

    const spaceBelow = window.innerHeight - triggerRect.bottom - SIDE_OFFSET - COLLISION_PADDING
    const spaceAbove = triggerRect.top - SIDE_OFFSET - COLLISION_PADDING

    // Flip to top if it overflows below and there is more space above (shadcn / Radix Popper behavior)
    const side: 'top' | 'bottom' =
      spaceBelow < menuHeight && spaceAbove > spaceBelow ? 'top' : 'bottom'

    const rawTop =
      side === 'top'
        ? triggerRect.top - menuHeight - SIDE_OFFSET
        : triggerRect.bottom + SIDE_OFFSET

    const top = Math.max(
      COLLISION_PADDING,
      Math.min(rawTop, window.innerHeight - menuHeight - COLLISION_PADDING),
    )

    // Right-align to trigger, clamped inside viewport
    const rawLeft = triggerRect.right - menuWidth
    const left = Math.max(
      COLLISION_PADDING,
      Math.min(rawLeft, window.innerWidth - menuWidth - COLLISION_PADDING),
    )

    setPosition({
      top,
      left,
      minWidth: triggerRect.width,
      side,
    })
  }, [])

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    setActiveIndex(currentIndex)
    updatePosition()
  }, [open, currentIndex, updatePosition])

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return
      }
      setOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((prev) => (prev + 1) % THEME_OPTIONS.length)
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((prev) => (prev - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length)
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        const chosen = THEME_OPTIONS[activeIndex]
        if (chosen) {
          setTheme(chosen.value)
          setOpen(false)
          triggerRef.current?.focus()
        }
      }
    }

    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, activeIndex, setTheme, updatePosition])

  return (
    <div className='relative'>
      <button
        ref={triggerRef}
        type='button'
        aria-haspopup='listbox'
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className='inline-flex h-9 min-w-36 cursor-pointer items-center justify-between gap-2 rounded-lg border border-zinc-200/90 bg-white px-3 text-sm font-medium text-zinc-900 transition-colors select-none hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-white/[0.14] dark:bg-[#18181e] dark:text-zinc-100 dark:hover:border-white/[0.24] dark:hover:bg-[#22222a]'
      >
        <span className='flex items-center gap-2'>
          <CurrentIcon
            aria-hidden='true'
            className='h-4 w-4 text-zinc-500 dark:text-zinc-400'
          />
          <span>{currentOption.label}</span>
        </span>
        <ChevronDown
          aria-hidden='true'
          className={[
            'h-4 w-4 text-zinc-400 transition-transform duration-150 dark:text-zinc-400',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {open
        ? createPortal(
            <ul
              ref={menuRef}
              role='listbox'
              data-side={position?.side ?? 'bottom'}
              aria-label='Appearance theme'
              style={
                position
                  ? {
                      top: position.top,
                      left: position.left,
                      minWidth: position.minWidth,
                    }
                  : { top: -9999, left: -9999, visibility: 'hidden' }
              }
              className='fixed z-50 w-40 rounded-xl border border-zinc-200/90 bg-white p-1 shadow-xl shadow-black/10 select-none dark:border-white/[0.14] dark:bg-[#18181e] dark:shadow-black/60'
            >
              {THEME_OPTIONS.map((option, index) => {
                const OptionIcon = option.icon
                const isSelected = option.value === theme
                const isActive = index === activeIndex

                return (
                  <li key={option.value} role='option' aria-selected={isSelected}>
                    <button
                      type='button'
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => {
                        setTheme(option.value)
                        setOpen(false)
                        triggerRef.current?.focus()
                      }}
                      className={[
                        'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors focus:outline-none',
                        isActive
                          ? 'bg-zinc-100 text-zinc-950 dark:bg-white/[0.08] dark:text-white'
                          : 'text-zinc-600 dark:text-zinc-300',
                        isSelected ? 'font-medium' : '',
                      ].join(' ')}
                    >
                      <span className='flex items-center gap-2'>
                        <OptionIcon
                          aria-hidden='true'
                          className='h-4 w-4 text-zinc-500 dark:text-zinc-400'
                        />
                        <span>{option.label}</span>
                      </span>
                      {isSelected && (
                        <Check
                          aria-hidden='true'
                          className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400'
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>,
            document.body,
          )
        : null}
    </div>
  )
}
