import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { BadgeRequestItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const badgeService = {
  async getHonors(params?: Record<string, string | number>): Promise<BadgeRequestItem[]> {
    const res = await apiClient.get<ApiResponse<BadgeRequestItem[]>>(API_ENDPOINTS.BADGES_HONORS, { params });
    return res.data.data;
  },

  async getMyProgress(): Promise<{
    summary: { total: number; approved: number; pending: number; revision: number };
    requests: BadgeRequestItem[];
  }> {
    const res = await apiClient.get<
      ApiResponse<{
        summary: { total: number; approved: number; pending: number; revision: number };
        requests: BadgeRequestItem[];
      }>
    >(API_ENDPOINTS.BADGES_MY_PROGRESS);
    return res.data.data;
  },

  async requestBadge(payload: FormData | Record<string, unknown>): Promise<BadgeRequestItem> {
    const res = await apiClient.post<ApiResponse<BadgeRequestItem>>(API_ENDPOINTS.BADGES_REQUEST, payload);
    return res.data.data;
  },

  async listRequests(params?: Record<string, string | number>): Promise<BadgeRequestItem[]> {
    const res = await apiClient.get<ApiResponse<BadgeRequestItem[]>>(API_ENDPOINTS.BADGES_REQUESTS, {
      params,
    });
    return res.data.data;
  },

  async review(id: string, payload: { status: 'pending' | 'approved' | 'revision'; remarks?: string }): Promise<BadgeRequestItem> {
    const res = await apiClient.patch<ApiResponse<BadgeRequestItem>>(
      `${API_ENDPOINTS.BADGES_REQUESTS}/${id}`,
      payload,
    );
    return res.data.data;
  },
};
