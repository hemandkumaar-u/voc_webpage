import { createContext, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { vocLogo } from '../assets';
import { DEFAULT_SITE_CONTENT } from '../config/defaultContent.config';
import { contentService } from '../services/content.service';
import { CMS_PAGE_KEYS } from '../types/content.types';
import type { CmsPageData, CmsPageKey, SiteContentMap } from '../types/content.types';

export interface ContentContextValue {
  content: SiteContentMap;
  loading: boolean;
  getText: (pageKey: CmsPageKey, fieldKey: string) => string;
  getImage: (pageKey: CmsPageKey, imageKey: string) => string;
  refreshContent: () => Promise<void>;
  updatePageLocal: (pageKey: CmsPageKey, data: CmsPageData) => void;
}

export const ContentContext = createContext<ContentContextValue | null>(null);

function mergeContent(remote?: Partial<Record<CmsPageKey, CmsPageData>>): SiteContentMap {
  const merged = {} as SiteContentMap;
  for (const key of CMS_PAGE_KEYS) {
    const defaults = DEFAULT_SITE_CONTENT[key];
    const incoming = remote?.[key];
    merged[key] = {
      texts: { ...defaults.texts, ...(incoming?.texts || {}) },
      images: { ...defaults.images, ...(incoming?.images || {}) },
      updatedAt: incoming?.updatedAt,
    };
  }
  return merged;
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContentMap>(() => mergeContent());
  const [loading, setLoading] = useState<boolean>(true);

  const refreshContent = useCallback(async () => {
    try {
      const remote = await contentService.getAll();
      setContent(mergeContent(remote));
    } catch {
      setContent(mergeContent());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/svg+xml';
    link.href = vocLogo;
  }, []);

  const getText = useCallback(
    (pageKey: CmsPageKey, fieldKey: string): string => {
      return content[pageKey]?.texts[fieldKey] ?? DEFAULT_SITE_CONTENT[pageKey]?.texts[fieldKey] ?? '';
    },
    [content],
  );

  const getImage = useCallback(
    (pageKey: CmsPageKey, imageKey: string): string => {
      return content[pageKey]?.images[imageKey] ?? DEFAULT_SITE_CONTENT[pageKey]?.images[imageKey] ?? '';
    },
    [content],
  );

  const updatePageLocal = useCallback((pageKey: CmsPageKey, data: CmsPageData) => {
    setContent((prev) => ({
      ...prev,
      [pageKey]: {
        texts: { ...DEFAULT_SITE_CONTENT[pageKey].texts, ...data.texts },
        images: { ...DEFAULT_SITE_CONTENT[pageKey].images, ...data.images },
        updatedAt: data.updatedAt,
      },
    }));
  }, []);

  const isInstantAuthRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname === '/login' || window.location.pathname === '/register');

  if (loading && !isInstantAuthRoute) {
    return (
      <div className="content-boot-loader" role="status" aria-label="Loading">
        <div className="content-boot-loader__spinner" />
      </div>
    );
  }

  return (
    <ContentContext.Provider
      value={{ content, loading, getText, getImage, refreshContent, updatePageLocal }}
    >
      {children}
    </ContentContext.Provider>
  );
}
