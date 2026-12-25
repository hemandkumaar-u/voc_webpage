import { useContext } from 'react';
import { ContentContext } from '../context/ContentContext';
import type { ContentContextValue } from '../context/ContentContext';

export function useSiteContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used within ContentProvider');
  }
  return ctx;
}
