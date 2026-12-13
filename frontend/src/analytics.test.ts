import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const origin = 'https://study-planner.example'
const id = 'G-TEST123'
const append = vi.fn()
const storage = new Map<string, string>()
const browser: { dataLayer?: IArguments[]; location: { origin: string } } = {
  location: { origin },
}

beforeEach(() => {
  vi.resetModules()
  storage.clear()
  append.mockClear()
  delete browser.dataLayer
  browser.location.origin = origin
  vi.stubEnv('MODE', 'production')
  vi.stubEnv('PROD', true)
  vi.stubEnv('VITE_GA4_MEASUREMENT_ID', id)
  vi.stubEnv('VITE_GA4_ALLOWED_ORIGIN', origin)
  vi.stubGlobal('window', Object.assign(browser, {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  }))
  vi.stubGlobal('document', { createElement: () => ({}), head: { append }, cookie: '' })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const events = () =>
  (browser.dataLayer ?? []).map(args => Array.from(args)).filter(args => args[0] === 'event')

describe('Browser upload analytics', () => {
  it('loads no tag before opt-in or after declining', async () => {
    const analytics = await import('./analytics')
    analytics.trackDocumentUploadCompleted()
    analytics.setAnalyticsChoice('declined')
    analytics.trackDocumentUploadCompleted()
    expect(append).not.toHaveBeenCalled()
    expect(events()).toEqual([])
  })

  it('queues an allowlisted event without document or identity parameters, then stops on withdrawal', async () => {
    const analytics = await import('./analytics')
    analytics.setAnalyticsChoice('allowed')
    analytics.trackDocumentUploadCompleted()
    expect(append).toHaveBeenCalledTimes(1)
    expect(append).toHaveBeenCalledWith(expect.objectContaining({
      src: `https://www.googletagmanager.com/gtag/js?id=${id}`,
      referrerPolicy: 'no-referrer',
    }))
    analytics.setAnalyticsChoice('declined')
    analytics.trackDocumentUploadCompleted()
    expect(events()).toEqual([['event', 'document_upload_completed', { send_to: id }]])
    expect(window[`ga-disable-${id}`]).toBe(true)
  })

  it('disables the tag outside the production origin and production mode', async () => {
    const analytics = await import('./analytics')
    browser.location.origin = 'http://localhost:4173'
    expect(analytics.analyticsAvailable()).toBe(false)
    browser.location.origin = origin
    vi.stubEnv('MODE', 'test')
    analytics.setAnalyticsChoice('allowed')
    analytics.trackDocumentUploadCompleted()
    expect(append).not.toHaveBeenCalled()
  })
})
