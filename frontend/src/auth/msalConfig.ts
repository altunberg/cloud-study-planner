
import type { Configuration } from '@azure/msal-browser'

export const msalConfig: Configuration = {
  auth: {
    clientId: import.meta.env.VITE_ENTRA_CLIENT_ID,

    authority: `https://login.microsoftonline.com/${import.meta.env.VITE_ENTRA_TENANT_ID}`,

    redirectUri: `${window.location.origin}/`,

    postLogoutRedirectUri: `${window.location.origin}/`,
  },

  cache: {
    cacheLocation: 'sessionStorage',
  },
}

export const loginRequest = {
  scopes: [
    'openid',
    'profile',
    import.meta.env.VITE_ENTRA_API_SCOPE,
  ],
}
