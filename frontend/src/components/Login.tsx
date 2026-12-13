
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
      <section className="panel w-full max-w-md text-center">

        <svg viewBox="0 0 220 136" aria-hidden="true" className="mx-auto mb-6 w-52">
          <ellipse cx="110" cy="120" rx="89" ry="8" fill="#edf2e9"/>
          <circle cx="114" cy="67" r="64" fill="#f3f6df"/>
          <g transform="rotate(-8 110 72)">
            <rect x="58" y="19" width="98" height="101" rx="8" fill="#14665b"/>
            <rect x="66" y="15" width="86" height="101" rx="6" fill="#fffdf6" stroke="currentColor" strokeWidth="2"/>
            <path d="M78 32h37M94 51h44M94 71h34M94 91h40" stroke="#76988d" strokeWidth="4" strokeLinecap="round"/>
            <path d="M76 50l4 4 8-9M76 70l4 4 8-9" stroke="#14665b" strokeWidth="3" fill="none"/>
            <circle cx="81" cy="91" r="5" stroke="#76988d" fill="none"/>
          </g>
          <path d="M140 103l30-67q3-6 12 5l-31 67-12 10z" fill="#f6bf59" stroke="currentColor" strokeWidth="2"/>
          <path d="M140 103l11 5M166 45l11 5" stroke="currentColor" strokeWidth="2"/>
        </svg>
        <h2 className="mb-3 text-3xl font-semibold tracking-tight">
          Plan your study time
        </h2>

        <p className="mb-6 text-sm leading-relaxed text-gray-600">
          Organize your coursework, track progress and keep your study files together.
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
          className="primary w-full"
        >
          {inProgress === InteractionStatus.None
            ? 'Sign in with Microsoft'
            : 'Please wait...'}
        </button>

      </section>
    </main>
  )
}
