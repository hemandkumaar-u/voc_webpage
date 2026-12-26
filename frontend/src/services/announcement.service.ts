import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { AnnouncementItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const announcementService = {
  async listActive(): Promise<AnnouncementItem[]> {
    const res = await apiClient.get<ApiResponse<AnnouncementItem[]>>(API_ENDPOINTS.ANNOUNCEMENTS_ACTIVE);
    return res.data.data;
  },

  async listAll(): Promise<AnnouncementItem[]> {
    const res = await apiClient.get<ApiResponse<AnnouncementItem[]>>(API_ENDPOINTS.ANNOUNCEMENTS);
    return res.data.data;
  },

  async create(payload: Partial<AnnouncementItem>): Promise<AnnouncementItem> {
    const res = await apiClient.post<ApiResponse<AnnouncementItem>>(API_ENDPOINTS.ANNOUNCEMENTS, payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<AnnouncementItem>): Promise<AnnouncementItem> {
    const res = await apiClient.patch<ApiResponse<AnnouncementItem>>(
      `${API_ENDPOINTS.ANNOUNCEMENTS}/${id}`,
      payload,
    );
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.ANNOUNCEMENTS}/${id}`);
  },
};
