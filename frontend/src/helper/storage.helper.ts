export const STORAGE_KEYS = {
  TOKEN: 'voc_auth_token',
  USER: 'voc_auth_user',
  PRELOADER_SHOWN: 'voc_preloader_shown',
  COOKIE_CONSENT: 'voc_cookie_consent',
} as const;

export function getLocalStorageItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setLocalStorageItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    return;
  }
}

export function removeLocalStorageItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    return;
  }
}
