import { useState } from 'react';
import { Cookie } from 'lucide-react';
import {
  getLocalStorageItem,
  setLocalStorageItem,
  STORAGE_KEYS,
} from '../../helper/storage.helper';
import './CookieBanner.css';

export function CookieBanner() {
  const [visible, setVisible] = useState<boolean>(
    () => !getLocalStorageItem(STORAGE_KEYS.COOKIE_CONSENT),
  );

  if (!visible) {
    return null;
  }

  const handleChoice = (choice: 'accepted' | 'declined') => {
    setLocalStorageItem(STORAGE_KEYS.COOKIE_CONSENT, choice);
    setVisible(false);
  };

  return (
    <div className="cookie-banner" role="dialog" aria-live="polite" aria-label="Cookie notice">
      <div className="cookie-banner__body">
        <Cookie size={20} className="cookie-banner__icon" aria-hidden="true" />
        <p className="cookie-banner__text">
          <strong>Cookie Notice:</strong> We use essential session cookies to keep your portal
          login secure and remember your session. No advertising or tracking cookies are used.
        </p>
      </div>
      <div className="cookie-banner__actions">
        <button
          type="button"
          className="btn btn-outline-light btn-sm"
          onClick={() => handleChoice('declined')}
        >
          No
        </button>
        <button
          type="button"
          className="btn btn-gold btn-sm"
          onClick={() => handleChoice('accepted')}
        >
          OK, Accept Cookies
        </button>
      </div>
    </div>
  );
}
