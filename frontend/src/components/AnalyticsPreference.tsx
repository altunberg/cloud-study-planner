import { useState } from 'react'
import { analyticsAvailable, analyticsChoice, setAnalyticsChoice } from '../analytics'

export default function AnalyticsPreference() {
  const [choice, setChoice] = useState(analyticsChoice)
  if (!analyticsAvailable()) return null

  function choose(next: 'allowed' | 'declined') {
    setAnalyticsChoice(next)
    setChoice(next)
  }

  return (
    <div className="mt-2" aria-label="Browser analytics preferences">
      <p>
        {choice === null
          ? 'Allow optional browser analytics for successful uploads? The app works either way.'
          : `Optional browser analytics: ${choice === 'allowed' ? 'enabled' : 'disabled'}.`}
      </p>
      {choice !== 'allowed' && (
        <button type="button" className="mx-2 mt-1 underline" onClick={() => choose('allowed')}>
          Allow browser analytics
        </button>
      )}
      {choice !== 'declined' && (
        <button type="button" className="mx-2 mt-1 underline" onClick={() => choose('declined')}>
          {choice === 'allowed' ? 'Turn off browser analytics' : 'Decline'}
        </button>
      )}
    </div>
  )
}
