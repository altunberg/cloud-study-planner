
import { useState } from 'react'
import { useMsal } from '@azure/msal-react'
import { InteractionStatus } from '@azure/msal-browser'
import { loginRequest } from '../auth/msalConfig'

export default function Login() {
  const { instance, inProgress } = useMsal()
  const [error, setError] = useState('')

  const handleLogin = async () => {
    setError('')

    try {
      await instance.loginRedirect(loginRequest)
    } catch {
      setError('Sign-in failed. Please try again.')
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <section className="w-full max-w-sm rounded-md border border-gray-200 bg-white p-8">

        <h2 className="mb-3 text-2xl font-semibold">
          Sign in
        </h2>

        <p className="mb-6 text-sm leading-relaxed text-gray-600">
          Sign in to manage your study tasks and documents.
        </p>

        {error && (
          <p className="mb-4 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleLogin}
          disabled={inProgress !== InteractionStatus.None}
          className="w-full rounded bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {inProgress === InteractionStatus.None
            ? 'Sign in with Microsoft'
            : 'Please wait...'}
        </button>

      </section>
    </main>
  )
}
