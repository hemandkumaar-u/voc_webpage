import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse, PaginationMeta } from '../types/api.types';
import type { UserProfile } from '../types/auth.types';
import type { AdminStats } from '../types/domain.types';
import { apiClient } from './api.service';

export const adminService = {
  async getStats(): Promise<AdminStats> {
    const res = await apiClient.get<ApiResponse<AdminStats>>(API_ENDPOINTS.ADMIN_STATS);
    return res.data.data;
  },

  async getRoster(params?: Record<string, string | number>): Promise<{ items: UserProfile[]; meta?: PaginationMeta }> {
    const res = await apiClient.get<ApiResponse<UserProfile[]>>(API_ENDPOINTS.ADMIN_ROSTER, { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async updateUserStatus(id: string, isActive: boolean): Promise<UserProfile> {
    const res = await apiClient.patch<ApiResponse<UserProfile>>(
      `${API_ENDPOINTS.ADMIN_USERS}/${id}/status`,
      { isActive },
    );
    return res.data.data;
  },

  async updateUserRole(id: string, role: string): Promise<UserProfile> {
    const res = await apiClient.patch<ApiResponse<UserProfile>>(
      `${API_ENDPOINTS.ADMIN_USERS}/${id}/role`,
      { role },
    );
    return res.data.data;
  },
};
