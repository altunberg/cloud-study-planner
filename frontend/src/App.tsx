
import {
  useIsAuthenticated,
  useMsal,
} from '@azure/msal-react'

import { InteractionStatus } from '@azure/msal-browser'

import Home from './components/Home'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import AnalyticsPreference from './components/AnalyticsPreference'

function App() {
  const isAuthenticated = useIsAuthenticated()
  const { instance, accounts, inProgress } = useMsal()

  const handleLogout = async () => {
    try {
      await instance.logoutRedirect({
        account: accounts[0],
      })
    } catch {
      window.alert('Sign-out failed.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f6f7f2] text-[#193f3b]">

      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">

          <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <svg aria-hidden="true" className="size-9" viewBox="0 0 36 36">
              <rect width="36" height="36" rx="10" fill="#14665b" />
              <path d="M8 10q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1zM18 11v15" fill="none" stroke="white" strokeWidth="1.6" />
              <path d="M21 16l2 2 4-5" stroke="#e6ef8e" strokeWidth="2" fill="none" />
            </svg>
            Study Planner
          </h1>

          {isAuthenticated && (
            <div className="flex items-center gap-4">

              <span className="hidden sm:block text-sm text-gray-600">
                {accounts[0]?.name}
              </span>

              <button
                onClick={handleLogout}
                disabled={inProgress !== InteractionStatus.None}
                className="rounded border border-gray-300 px-3 py-2 text-sm hover:bg-gray-100"
              >
                Sign out
              </button>

            </div>
          )}

        </div>
      </header>

      {inProgress === InteractionStatus.Startup ||
      inProgress === InteractionStatus.HandleRedirect ? (
        <main className="flex flex-1 items-center justify-center">
          <p className="text-sm text-gray-500">
            Loading...
          </p>
        </main>
      ) : isAuthenticated ? (
        <Dashboard key={accounts[0]?.homeAccountId} />
      ) : new URLSearchParams(window.location.search).has('signin') ? (
        <Login />
      ) : (
        <Home />
      )}

      <footer className="border-t border-gray-200 bg-white px-4 py-4 text-center text-xs text-gray-500">
        Study Planner · Cloud Computing Project
        <AnalyticsPreference />
      </footer>

    </div>
  )
}

export default App
