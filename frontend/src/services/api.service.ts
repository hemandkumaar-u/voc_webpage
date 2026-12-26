import axios from 'axios';
import { env } from '../config/env.config';
import { getLocalStorageItem, removeLocalStorageItem, STORAGE_KEYS } from '../helper/storage.helper';

export const apiClient = axios.create({
  baseURL: env.API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = getLocalStorageItem(STORAGE_KEYS.TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = String(error.config?.url || '');
      if (!url.includes('/auth/login')) {
        removeLocalStorageItem(STORAGE_KEYS.TOKEN);
        removeLocalStorageItem(STORAGE_KEYS.USER);
      }
    }
    return Promise.reject(error);
  },
);

export function extractApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; errors?: Array<{ message: string }> } | undefined;
    if (data?.errors && data.errors.length > 0) {
      return `${data.message || 'Validation failed'}: ${data.errors.map((e) => e.message).join(', ')}`;
    }
    if (data?.message) {
      return data.message;
    }
    return error.message || fallback;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
