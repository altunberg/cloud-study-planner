
import {
  describe,
  expect,
  it,
  vi,
} from 'vitest'

vi.mock('../src/secrets', () => ({
  getAnalyticsCredentials: vi.fn(),
}))

import { buildAnalyticsPayload } from '../src/analytics'

describe('Analytics payload', () => {

  it('creates a task_created event', () => {
    const payload = buildAnalyticsPayload('task_created')

    expect(payload.events[0].name)
      .toBe('task_created')
  })

  it('creates a task_completed event', () => {
    const payload = buildAnalyticsPayload('task_completed')

    expect(payload.events[0].name)
      .toBe('task_completed')
  })

  it('includes a client ID', () => {
    const payload = buildAnalyticsPayload('task_created')

    expect(payload.client_id).toBeTruthy()
  })

  it('includes realtime parameters', () => {
    const payload = buildAnalyticsPayload('task_created')

    expect(payload.events[0].params.session_id)
      .toBeGreaterThan(0)

    expect(payload.events[0].params.engagement_time_msec)
      .toBeGreaterThan(0)
  })

  it('does not include personal information', () => {
    const payload = buildAnalyticsPayload('task_created')

    expect(payload).not.toHaveProperty('user_id')
    expect(payload).not.toHaveProperty('email')
    expect(payload.events[0].params)
      .not.toHaveProperty('title')
  })

})
