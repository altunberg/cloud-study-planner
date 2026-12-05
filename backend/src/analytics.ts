
import { randomInt } from 'node:crypto'

import { getAnalyticsCredentials } from './secrets'

export type AnalyticsEvent =
  | 'task_created'
  | 'task_completed'

export function buildAnalyticsPayload(
  eventName: AnalyticsEvent,
) {
  const sessionId = Math.floor(Date.now() / 1000)

  const clientId =
    `${randomInt(100000000, 999999999)}.${sessionId}`

  return {
    client_id: clientId,

    consent: {
      ad_user_data: 'DENIED',
      ad_personalization: 'DENIED',
    },

    events: [
      {
        name: eventName,

        params: {
          session_id: sessionId,
          engagement_time_msec: 100,
        },
      },
    ],
  }
}

export async function trackEvent(
  eventName: AnalyticsEvent,
): Promise<void> {

  try {
    const credentials = await getAnalyticsCredentials()

    const url = new URL(
      'https://www.google-analytics.com/mp/collect',
    )

    url.searchParams.set(
      'measurement_id',
      credentials.measurementId,
    )

    url.searchParams.set(
      'api_secret',
      credentials.apiSecret,
    )

    const response = await fetch(url, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(
        buildAnalyticsPayload(eventName),
      ),

      signal: AbortSignal.timeout(2000),
    })

    if (!response.ok) {
      console.warn(
        'Analytics request failed',
        response.status,
      )

      return
    }

    console.log(
      'Analytics request accepted',
      eventName,
    )

  } catch {
    console.warn(
      'Analytics event could not be sent',
    )
  }
}
