import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse, PaginationMeta } from '../types/api.types';
import type { GalleryItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const galleryService = {
  async listApproved(params?: Record<string, string | number>): Promise<{ items: GalleryItem[]; meta?: PaginationMeta }> {
    const res = await apiClient.get<ApiResponse<GalleryItem[]>>(API_ENDPOINTS.GALLERY, { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async listPending(): Promise<GalleryItem[]> {
    const res = await apiClient.get<ApiResponse<GalleryItem[]>>(API_ENDPOINTS.GALLERY_PENDING);
    return res.data.data;
  },

  async upload(payload: FormData | Record<string, unknown>): Promise<GalleryItem> {
    const res = await apiClient.post<ApiResponse<GalleryItem>>(API_ENDPOINTS.GALLERY, payload);
    return res.data.data;
  },

  async approve(id: string, approved = true): Promise<GalleryItem> {
    const res = await apiClient.patch<ApiResponse<GalleryItem>>(`${API_ENDPOINTS.GALLERY}/${id}/approve`, {
      approved,
    });
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.GALLERY}/${id}`);
  },
};
