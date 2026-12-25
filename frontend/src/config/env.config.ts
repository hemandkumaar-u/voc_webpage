export const env = {
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:5000/api/v1',
  GOOGLE_CLIENT_ID: (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '',
} as const;
