export const CMS_PAGE_KEYS = [
  'global',
  'home',
  'about',
  'sections',
  'events',
  'resources',
  'tech_team',
  'join',
] as const;

export type CmsPageKey = (typeof CMS_PAGE_KEYS)[number];

export interface CmsPageData {
  texts: Record<string, string>;
  images: Record<string, string>;
  updatedAt?: string;
}

export type SiteContentMap = Record<CmsPageKey, CmsPageData>;

export interface CmsFieldMeta {
  key: string;
  label: string;
  multiline?: boolean;
}

export interface CmsImageMeta {
  key: string;
  label: string;
}

export interface CmsPageConfig {
  pageKey: CmsPageKey;
  label: string;
  textFields: CmsFieldMeta[];
  imageFields: CmsImageMeta[];
}
