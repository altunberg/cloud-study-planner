type Choice = 'allowed' | 'declined'

declare global {
  interface Window {
    dataLayer?: unknown[]
    [key: `ga-disable-${string}`]: boolean | undefined
  }
}

const preferenceKey = 'study-planner.analytics'
let choice: Choice | undefined
let configured = false

function measurementId(): string | undefined {
  const id = import.meta.env.VITE_GA4_MEASUREMENT_ID
  return import.meta.env.PROD && import.meta.env.MODE === 'production' &&
    window.location.origin === import.meta.env.VITE_GA4_ALLOWED_ORIGIN &&
    /^G-[A-Z0-9]+$/.test(id ?? '') ? id : undefined
}

const gtag: (...args: unknown[]) => void = function () {
  // Google tag consumes the arguments object in its documented queue format.
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments)
}

export function analyticsAvailable(): boolean {
  return measurementId() !== undefined
}

export function analyticsChoice(): Choice | null {
  if (choice) return choice
  try {
    const stored = window.localStorage.getItem(preferenceKey)
    if (stored === 'allowed' || stored === 'declined') return stored
  } catch {
    // The current page can still remember a choice without browser storage.
  }
  return null
}

function initializeTag(id: string) {
  window[`ga-disable-${id}`] = false
  if (configured) return

  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  gtag('consent', 'update', { analytics_storage: 'granted' })
  gtag('js', new Date())
  gtag('config', id, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_domain: 'none',
    cookie_flags: 'SameSite=Lax;Secure',
    page_location: `${window.location.origin}/`,
    page_referrer: '',
    page_title: 'Cloud Study Planner',
  })

  const script = document.createElement('script')
  script.async = true
  script.referrerPolicy = 'no-referrer'
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  document.head.append(script)
  configured = true
}

export function setAnalyticsChoice(next: Choice) {
  const id = measurementId()
  if (!id) return

  choice = next
  try {
    window.localStorage.setItem(preferenceKey, next)
  } catch {
    // Keep the preference in memory when browser storage is blocked.
  }

  if (next === 'allowed') {
    if (configured) {
      window[`ga-disable-${id}`] = false
      gtag('consent', 'update', { analytics_storage: 'granted' })
    } else {
      initializeTag(id)
    }
  } else {
    window[`ga-disable-${id}`] = true
    if (configured) gtag('consent', 'update', { analytics_storage: 'denied' })
    for (const name of ['_ga', `_ga_${id.slice(2)}`]) {
      document.cookie = `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`
    }
  }
}

export function trackDocumentUploadCompleted() {
  const id = measurementId()
  if (!id || analyticsChoice() !== 'allowed') return

  initializeTag(id)
  gtag('event', 'document_upload_completed', { send_to: id })
}
