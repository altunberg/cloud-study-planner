
import {
  useIsAuthenticated,
  useMsal,
} from '@azure/msal-react'

import { InteractionStatus } from '@azure/msal-browser'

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
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">

      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">

          <h1 className="text-lg font-semibold">
            Study Planner
          </h1>

          {isAuthenticated ? (
            <div className="flex items-center gap-4">

              <span className="text-sm text-gray-600">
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
          ) : (
            <span className="text-sm text-gray-500">
              Sign in
            </span>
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
      ) : (
        <Login />
      )}

      <footer className="border-t border-gray-200 bg-white py-4 text-center text-xs text-gray-500">
        Study Planner · Cloud Computing Project
        <AnalyticsPreference />
      </footer>

    </div>
  )
}

export default App
