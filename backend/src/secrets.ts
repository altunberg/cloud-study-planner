
import {
  SecretsManagerClient,
  GetSecretValueCommand,
} from '@aws-sdk/client-secrets-manager'

const client = new SecretsManagerClient({})

export interface AnalyticsCredentials {
  measurementId: string
  apiSecret: string
}

let cachedCredentials: AnalyticsCredentials | undefined
let cacheExpiresAt = 0

const CACHE_DURATION = 5 * 60 * 1000

export async function getAnalyticsCredentials():
  Promise<AnalyticsCredentials> {

  if (
    cachedCredentials &&
    Date.now() < cacheExpiresAt
  ) {
    return cachedCredentials
  }

  const secretName = process.env.ANALYTICS_SECRET_NAME

  if (!secretName) {
    throw new Error('Analytics secret is not configured')
  }

  const result = await client.send(
    new GetSecretValueCommand({
      SecretId: secretName,
    }),
    {
      abortSignal: AbortSignal.timeout(2000),
    },
  )

  if (!result.SecretString) {
    throw new Error('Analytics secret is empty')
  }

  const credentials = JSON.parse(
    result.SecretString,
  ) as Partial<AnalyticsCredentials>

  if (
    typeof credentials.measurementId !== 'string' ||
    typeof credentials.apiSecret !== 'string' ||
    !credentials.measurementId ||
    !credentials.apiSecret
  ) {
    throw new Error('Invalid analytics credentials')
  }

  cachedCredentials = {
    measurementId: credentials.measurementId,
    apiSecret: credentials.apiSecret,
  }

  cacheExpiresAt = Date.now() + CACHE_DURATION

  return cachedCredentials
}
