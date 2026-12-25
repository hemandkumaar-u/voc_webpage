import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { TeamMemberItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const teamService = {
  async list(params?: { group?: string; category?: string }): Promise<TeamMemberItem[]> {
    const res = await apiClient.get<ApiResponse<TeamMemberItem[]>>(API_ENDPOINTS.TEAM, { params });
    return res.data.data;
  },

  async create(payload: Partial<TeamMemberItem> | FormData): Promise<TeamMemberItem> {
    const res = await apiClient.post<ApiResponse<TeamMemberItem>>(API_ENDPOINTS.TEAM, payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<TeamMemberItem> | FormData): Promise<TeamMemberItem> {
    const res = await apiClient.patch<ApiResponse<TeamMemberItem>>(`${API_ENDPOINTS.TEAM}/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.TEAM}/${id}`);
  },
};
