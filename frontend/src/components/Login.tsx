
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
    <main className="flex flex-1 items-center justify-center px-4 py-8">
      <section className="w-full max-w-sm rounded-2xl border border-[#dce5dc] bg-white p-7 sm:p-9">
        <h2 className="text-2xl font-semibold tracking-tight">Sign in to Study Planner</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Use your university account to access your tasks and files.
        </p>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        <button
          type="button"
          onClick={handleLogin}
          disabled={inProgress !== InteractionStatus.None}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
            <path fill="#f25022" d="M0 0h11v11H0z" />
            <path fill="#7fba00" d="M13 0h11v11H13z" />
            <path fill="#00a4ef" d="M0 13h11v11H0z" />
            <path fill="#ffb900" d="M13 13h11v11H13z" />
          </svg>
          {inProgress === InteractionStatus.None ? 'Sign in with Microsoft' : 'Signing in…'}
        </button>
        <a href="/" className="mt-6 inline-block text-sm text-teal-800 hover:underline">
          ← Back to home
        </a>
      </section>
    </main>
  )
}
