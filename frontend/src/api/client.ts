
import {
  InteractionRequiredAuthError,
} from '@azure/msal-browser'

import type {
  IPublicClientApplication,
  AccountInfo,
} from '@azure/msal-browser'

const API_URL = import.meta.env.VITE_API_URL

export async function apiRequest<T>(
  instance: IPublicClientApplication,
  account: AccountInfo,
  path: string,
  options: RequestInit = {},
): Promise<T> {

  const request = {
    account,
    scopes: [
      import.meta.env.VITE_ENTRA_API_SCOPE,
    ],
  }

  let accessToken: string

  try {
    const result = await instance.acquireTokenSilent(request)
    accessToken = result.accessToken

  } catch (error) {
    if (error instanceof InteractionRequiredAuthError) {
      await instance.acquireTokenRedirect(request)
    }

    throw error
  }

  const headers = new Headers(options.headers)

  headers.set('Authorization', `Bearer ${accessToken}`)
  headers.set('Content-Type', 'application/json')

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.error || data.message || 'Request failed',
    )
  }

  return data as T
}
