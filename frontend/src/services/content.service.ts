import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { CmsPageData, CmsPageKey } from '../types/content.types';
import { apiClient } from './api.service';

export const contentService = {
  async getAll(): Promise<Partial<Record<CmsPageKey, CmsPageData>>> {
    const res = await apiClient.get<ApiResponse<Partial<Record<CmsPageKey, CmsPageData>>>>(
      API_ENDPOINTS.CONTENT,
      { params: { _t: Date.now() } },
    );
    return res.data.data;
  },

  async updatePage(pageKey: CmsPageKey, payload: CmsPageData): Promise<CmsPageData> {
    const res = await apiClient.put<ApiResponse<CmsPageData>>(
      `${API_ENDPOINTS.CONTENT}/${pageKey}`,
      payload,
    );
    return res.data.data;
  },

  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await apiClient.post<ApiResponse<{ imageUrl: string }>>(
      API_ENDPOINTS.CONTENT_UPLOAD,
      formData,
    );
    return res.data.data.imageUrl;
  },
};
