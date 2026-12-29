export const env = {
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api/v1',
  TURNSTILE_SITE_KEY: (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) || '',
} as const;
