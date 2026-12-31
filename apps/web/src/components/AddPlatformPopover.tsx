import { useUser } from '@clerk/clerk-react'
import { AlertCircle, Check, LoaderCircle, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useCreateEndeavor, useUserEndeavorsWithPlatforms } from '@/api/endeavors'
import { usePlatforms } from '@/api/platforms'
import { getPlatformMeta } from '@/components/PlatformIcon'

export function extractUsername(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  // Gracefully extract handle if user pastes a full profile URL
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('/')) {
    const parts = trimmed.split('/').filter(Boolean)
    return (parts[parts.length - 1] ?? '').replace(/^@/, '')
  }
  return trimmed.replace(/^@/, '')
}

type AddPlatformFormProps = {
  onSuccess?: () => void
  autoFocus?: boolean
}

export function AddPlatformForm({ onSuccess, autoFocus = false }: AddPlatformFormProps) {
  const { user } = useUser()
  const { data: platforms } = usePlatforms()
  const { data: endeavors } = useUserEndeavorsWithPlatforms(user?.id ?? '')
  const createEndeavor = useCreateEndeavor()

  const connectedByPlatformId = new Map(
    endeavors?.map((endeavor) => [endeavor.platformId, endeavor.username]),
  )
  const [selectedPlatformId, setSelectedPlatformId] = useState<number | null>(null)
  const [username, setUsername] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const allConnected =
    Array.isArray(platforms) &&
    platforms.length > 0 &&
    platforms.every((platform) => connectedByPlatformId.has(platform.id))

  const selectedPlatform = platforms?.find((platform) => platform.id === selectedPlatformId) ?? null
  const selectedMeta = selectedPlatform ? getPlatformMeta(selectedPlatform.title) : null

  useEffect(() => {
    const firstAvailable = platforms?.find((platform) => !connectedByPlatformId.has(platform.id))
    if (selectedPlatformId === null || connectedByPlatformId.has(selectedPlatformId)) {
      setSelectedPlatformId(firstAvailable?.id ?? null)
    }
  }, [endeavors, platforms, selectedPlatformId])

  useEffect(() => {
    setErrorMsg(null)
  }, [selectedPlatformId])

  useEffect(() => {
    if (autoFocus && !allConnected) {
      inputRef.current?.focus()
    }
  }, [autoFocus, selectedPlatformId, allConnected])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMsg(null)

    const cleanUsername = extractUsername(username)
    if (!cleanUsername) {
      setErrorMsg('Enter a username to connect.')
      return
    }

    if (!user?.id || selectedPlatformId === null || connectedByPlatformId.has(selectedPlatformId)) {
      setErrorMsg('Select an available platform to connect.')
      return
    }

    try {
      await createEndeavor.mutateAsync({
        userId: user.id,
        platformId: selectedPlatformId,
        username: cleanUsername,
      })
      setUsername('')
      onSuccess?.()
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not connect profile. Check the username and try again.'
      setErrorMsg(message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
      <div className='flex flex-col gap-1.5' role='radiogroup' aria-label='Choose a platform'>
        {platforms?.map((platform) => {
          const meta = getPlatformMeta(platform.title)
          const connectedHandle = connectedByPlatformId.get(platform.id)
          const isAlreadyAdded = connectedHandle !== undefined
          const isSelected = selectedPlatformId === platform.id
          const isDisabled = isAlreadyAdded || createEndeavor.isPending

          return (
            <button
              key={platform.id}
              type='button'
              role='radio'
              aria-checked={isSelected}
              disabled={isDisabled}
              onClick={() => {
                setSelectedPlatformId(platform.id)
                inputRef.current?.focus()
              }}
              className={[
                'flex h-11 w-full items-center justify-between gap-3 rounded-xl border px-3 text-left transition-colors focus:outline-none',
                isSelected
                  ? 'border-emerald-500/60 bg-emerald-500/[0.07] text-zinc-950 dark:border-emerald-400/50 dark:bg-emerald-400/[0.08] dark:text-white'
                  : isAlreadyAdded
                    ? 'cursor-default border-transparent bg-zinc-100/70 text-zinc-500 dark:bg-white/[0.03] dark:text-zinc-400'
                    : 'cursor-pointer border-zinc-200/80 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 dark:border-white/[0.1] dark:bg-[#18181e] dark:text-zinc-200 dark:hover:border-white/[0.2] dark:hover:bg-[#22222a] dark:hover:text-white',
              ].join(' ')}
            >
              <span className='flex min-w-0 items-center gap-2.5'>
                <span
                  className={[
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                    isSelected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : isAlreadyAdded
                        ? 'text-zinc-400 dark:text-zinc-500'
                        : 'text-zinc-500 dark:text-zinc-400',
                  ].join(' ')}
                >
                  {meta.icon('h-4 w-4')}
                </span>
                <span className='truncate text-sm font-medium'>{platform.title}</span>
              </span>

              {isAlreadyAdded ? (
                <span className='flex shrink-0 items-center gap-1.5 font-mono text-xs text-zinc-500 dark:text-zinc-400'>
                  <span className='max-w-28 truncate'>@{connectedHandle}</span>
                  <Check
                    aria-hidden='true'
                    className='h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400'
                  />
                </span>
              ) : (
                <span
                  aria-hidden='true'
                  className={[
                    'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors',
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500 dark:border-emerald-400 dark:bg-emerald-400'
                      : 'border-zinc-300 dark:border-zinc-600',
                  ].join(' ')}
                >
                  {isSelected && <span className='h-1.5 w-1.5 rounded-full bg-white dark:bg-zinc-950' />}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {!allConnected && selectedPlatform && selectedMeta && (
        <div className='flex flex-col gap-1.5'>
          <label
            htmlFor='connect-username'
            className='text-xs font-medium text-zinc-500 dark:text-zinc-300'
          >
            {selectedPlatform.title} handle
          </label>
          <div className='flex h-10 w-full items-center overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors focus-within:border-zinc-400 dark:border-white/[0.14] dark:bg-[#18181e] dark:focus-within:border-white/[0.32]'>
            <span className='shrink-0 pl-3 font-mono text-xs text-zinc-400 select-none dark:text-zinc-400'>
              {selectedMeta.prefix}
            </span>
            <input
              ref={inputRef}
              id='connect-username'
              name='username'
              type='text'
              autoCapitalize='none'
              autoCorrect='off'
              spellCheck={false}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                if (errorMsg) setErrorMsg(null)
              }}
              placeholder={selectedMeta.placeholder}
              disabled={createEndeavor.isPending}
              className='h-full min-w-0 flex-1 bg-transparent pr-3 pl-0.5 font-mono text-sm text-zinc-950 placeholder-zinc-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:text-white dark:placeholder-zinc-500'
            />
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role='alert'
          className='flex items-start gap-2 rounded-lg border border-red-200/80 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300'
        >
          <AlertCircle aria-hidden='true' className='mt-0.5 h-3.5 w-3.5 shrink-0' />
          <span>{errorMsg}</span>
        </div>
      )}

      <button
        type='submit'
        disabled={
          selectedPlatformId === null ||
          allConnected ||
          createEndeavor.isPending ||
          !username.trim()
        }
        className='inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 dark:disabled:bg-white/[0.08] dark:disabled:text-zinc-500'
      >
        {createEndeavor.isPending ? (
          <>
            <LoaderCircle aria-hidden='true' className='h-4 w-4 animate-spin' />
            <span>Connecting...</span>
          </>
        ) : allConnected ? (
          <span>All platforms connected</span>
        ) : (
          <span>Connect {selectedPlatform?.title ?? 'platform'}</span>
        )}
      </button>
    </form>
  )
}

export function AddPlatformPopover() {
  const { user } = useUser()
  const { data: platforms } = usePlatforms()
  const { data: endeavors } = useUserEndeavorsWithPlatforms(user?.id ?? '')

  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const addedPlatformIds = new Set(endeavors?.map((endeavor) => endeavor.platformId))
  const allConnected =
    Array.isArray(platforms) &&
    platforms.length > 0 &&
    platforms.every((platform) => addedPlatformIds.has(platform.id))

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className='relative'>
      <button
        type='button'
        disabled={allConnected}
        aria-expanded={open}
        aria-haspopup='dialog'
        title={allConnected ? 'All platforms connected' : 'Connect a platform'}
        onClick={() => setOpen((prev) => !prev)}
        className='inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200/90 bg-white px-3 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.14] dark:bg-[#18181e] dark:text-zinc-100 dark:hover:border-white/[0.24] dark:hover:bg-[#22222a] dark:hover:text-white'
      >
        <Plus aria-hidden='true' className='h-4 w-4' />
        <span>Add platform</span>
      </button>

      {open && (
        <>
          {/* Mobile backdrop */}
          <div
            aria-hidden='true'
            onClick={() => setOpen(false)}
            className='fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] sm:hidden'
          />

          <div
            role='dialog'
            aria-label='Connect a platform'
            className='fixed inset-x-4 top-20 z-50 mx-auto max-w-sm rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xl shadow-black/15 sm:absolute sm:inset-x-auto sm:top-[calc(100%+0.5rem)] sm:right-0 sm:mx-0 sm:w-96 sm:max-w-none sm:p-5 dark:border-white/[0.14] dark:bg-[#121217] dark:shadow-black/60'
          >
            <div className='mb-4 flex items-center justify-between'>
              <div>
                <h2 className='text-sm font-semibold text-zinc-950 dark:text-white'>
                  Add platform
                </h2>
                <p className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
                  Sync public activity from another profile.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                aria-label='Close'
                className='inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100'
              >
                <X aria-hidden='true' className='h-4 w-4' />
              </button>
            </div>

            <AddPlatformForm autoFocus onSuccess={() => setOpen(false)} />
          </div>
        </>
      )}
    </div>
  )
}
