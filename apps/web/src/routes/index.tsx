import { useUser } from '@clerk/clerk-react'
import { createFileRoute } from '@tanstack/react-router'
import { Check, LoaderCircle, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useCreateEndeavor, useUserEndeavorsWithPlatforms } from '@/api/endeavors'
import { usePlatforms } from '@/api/platforms'
import { Activity } from '@/components/heatmap/Activity'
import { DotmSquare12 } from '@/components/ui/dotm-square-12'

export const Route = createFileRoute('/')({
  component: IndexPage,
})

function IndexPage() {
  const { user } = useUser()

  const { data: platforms } = usePlatforms()
  const { data: endeavors, refetch } = useUserEndeavorsWithPlatforms(user?.id ?? '')
  const createEndeavor = useCreateEndeavor()
  const hasNoEndeavors = Array.isArray(endeavors) && endeavors.length === 0
  const addedPlatformIds = new Set(endeavors?.map((endeavor) => endeavor.platformId))
  const [selectedPlatformId, setSelectedPlatformId] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const selectedPlatformIndex = Math.max(
    0,
    platforms?.findIndex((platform) => platform.id === selectedPlatformId) ?? 0,
  )
  const platformCount = platforms?.length ?? 3

  useEffect(() => {
    const firstAvailablePlatform = platforms?.find((platform) => !addedPlatformIds.has(platform.id))

    if (selectedPlatformId === null || addedPlatformIds.has(selectedPlatformId)) {
      setSelectedPlatformId(firstAvailablePlatform?.id ?? null)
    }
  }, [endeavors, platforms, selectedPlatformId])

  useEffect(() => {
    setErrorMsg(null)
  }, [selectedPlatformId])

  async function formAction(formData: FormData) {
    setErrorMsg(null)
    const platform_id = parseInt(formData.get('platform_id') as string)
    const username = ((formData.get('username') as string) || '').trim()

    if (!username) {
      setErrorMsg('Please enter a username.')
      return
    }

    if (!user?.id || Number.isNaN(platform_id) || addedPlatformIds.has(platform_id)) {
      setErrorMsg('Platform selection and user authentication are required.')
      return
    }

    try {
      const res = await createEndeavor.mutateAsync({
        userId: user.id,
        platformId: platform_id,
        username: username,
      })
      refetch()
      console.log(res)
    } catch (error: any) {
      setErrorMsg(error?.message || 'Failed to connect profile. Please verify your username.')
      console.error('Failed to create endeavor:', error)
    }
  }

  return (
    <div className='grid min-w-0 gap-6 py-6'>
      <div className='mx-auto w-full max-w-6xl min-w-0'>
        <form
          action={formAction}
          className='flex min-w-0 flex-col gap-2 border border-zinc-200 bg-white p-2 shadow-xs transition-colors md:flex-row md:flex-wrap md:items-center lg:flex-nowrap dark:border-gray-800 dark:bg-gray-950/60 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.02)]'
        >
          <input type='hidden' name='platform_id' value={selectedPlatformId ?? ''} />

          <div
            className='relative flex h-auto w-full min-w-0 gap-1 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 p-1 select-none md:h-11 md:flex-[1_1_20rem] dark:border-gray-800 dark:bg-black'
            aria-label='Platform'
            role='radiogroup'
          >
            {selectedPlatformId !== null && (
              <div
                className='absolute top-1 left-1 h-[calc(100%-0.5rem)] rounded-md border border-zinc-300 bg-white shadow-xs transition-[left] duration-300 ease-out dark:border-gray-600 dark:bg-gray-800 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                style={{
                  left: `calc(0.25rem + ${selectedPlatformIndex} * ((100% - 0.5rem) / ${platformCount}))`,
                  width: `calc((100% - 0.5rem) / ${platformCount})`,
                }}
              />
            )}

            {platforms?.map((p) => {
              const isSelected = selectedPlatformId === p.id
              const isAlreadyAdded = addedPlatformIds.has(p.id)
              const isDisabled = isAlreadyAdded || createEndeavor.isPending

              return (
                <button
                  aria-checked={isSelected}
                  disabled={isDisabled}
                  className={[
                    'relative z-10 inline-flex min-h-9 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 text-xs font-semibold transition-colors focus:outline-none sm:px-3 sm:text-sm',
                    isSelected
                      ? 'text-zinc-950 dark:text-white'
                      : isDisabled
                        ? 'cursor-not-allowed text-zinc-400 dark:text-gray-700'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-gray-500 dark:hover:text-gray-200',
                  ].join(' ')}
                  key={p.id}
                  onClick={() => setSelectedPlatformId(p.id)}
                  role='radio'
                  type='button'
                >
                  {isAlreadyAdded && (
                    <span className='inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_0_0_1px_rgba(16,185,129,0.35),0_0_10px_rgba(16,185,129,0.28)] dark:bg-emerald-400 dark:text-black dark:shadow-[0_0_0_1px_rgba(16,185,129,0.45),0_0_12px_rgba(52,211,153,0.4)]'>
                      <Check aria-hidden='true' className='h-3 w-3 stroke-[4]' />
                    </span>
                  )}
                  <span className='min-w-0 truncate'>{p.title}</span>
                </button>
              )
            })}
          </div>

          <input
            name='username'
            type='text'
            placeholder='username'
            disabled={createEndeavor.isPending}
            className='h-11 w-full min-w-0 border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder-zinc-400 transition-colors focus:border-zinc-400 focus:outline-none disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400 md:flex-[1_1_14rem] dark:border-gray-800 dark:bg-black dark:text-white dark:placeholder-gray-500 dark:focus:border-gray-500 dark:disabled:bg-gray-950/40 dark:disabled:text-gray-500'
          />

          <button
            type='submit'
            disabled={selectedPlatformId === null || createEndeavor.isPending}
            className='inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 border border-emerald-600 bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors select-none hover:border-emerald-700 hover:bg-emerald-700 focus:border-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:border-zinc-200 disabled:bg-zinc-100 disabled:text-zinc-400 md:w-28 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:border-emerald-600 dark:hover:bg-emerald-900 dark:disabled:border-gray-800 dark:disabled:bg-gray-950 dark:disabled:text-gray-600'
          >
            {createEndeavor.isPending ? (
              <LoaderCircle aria-hidden='true' className='h-4 w-4 animate-spin' />
            ) : (
              <Plus aria-hidden='true' className='h-4 w-4 stroke-[3]' />
            )}
            <span>Add</span>
          </button>
        </form>
        {errorMsg && (
          <div className='animate-fade-in mt-2 text-xs font-semibold text-red-600 select-none dark:text-red-500'>
            {errorMsg}
          </div>
        )}
      </div>

      {hasNoEndeavors && (
        <section className='mx-auto flex w-full max-w-6xl flex-col items-center border border-zinc-200 bg-white px-6 py-12 text-center shadow-xs transition-colors select-none sm:px-10 sm:py-16 dark:border-gray-900 dark:bg-gray-950/40 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.02)]'>
          <div className='mb-5 flex size-16 items-center justify-center border border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/70 dark:bg-black dark:text-emerald-300'>
            <DotmSquare12 ariaLabel='No connections yet' size={42} dotSize={5} speed={1.1} bloom />
          </div>

          <h1 className='text-xl font-bold text-zinc-950 sm:text-2xl dark:text-white'>
            Add your first connection
          </h1>
          <p className='mt-3 max-w-md text-sm leading-6 text-zinc-500 dark:text-gray-400'>
            Choose a platform, enter your username, and HeatMap will build your activity view here.
          </p>
        </section>
      )}

      {/* {JSON.stringify(endeavors, null, 2)} */}
      {endeavors?.map((e) => (
        <div className='min-w-0' key={[e.userId, e.platformTitle].join('-')}>
          <Activity
            userId={e.userId ?? ''}
            username={e.username ?? ''}
            platform={e.platformTitle ?? ''}
            platform_id={e.platformId ?? 0}
            refetch={refetch}
          />
        </div>
      ))}
    </div>
  )
}
