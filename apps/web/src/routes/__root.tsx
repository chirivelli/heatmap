import { SignedIn, SignedOut } from '@clerk/clerk-react'
import { Outlet, createRootRoute } from '@tanstack/react-router'

import { LandingPage } from '@/components/LandingPage'
import { NavBar } from '@/components/NavBar'
import { useSyncUser } from '@/hooks/useSyncUser'

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  // Sync Clerk user to database when signed in
  useSyncUser()

  return (
    <>
      <SignedOut>
        <LandingPage />
      </SignedOut>

      <SignedIn>
        <div className='flex min-h-screen min-w-0 flex-col overflow-x-hidden bg-[#f7f7f8] font-sans text-zinc-950 transition-colors dark:bg-[#09090b] dark:text-zinc-50'>
          <NavBar />

          <div className='mx-auto w-full max-w-6xl min-w-0 grow px-4 sm:px-6 lg:px-8'>
            <Outlet />
          </div>
        </div>
      </SignedIn>
    </>
  )
}
