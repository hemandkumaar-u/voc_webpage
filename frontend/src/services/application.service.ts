import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { ApplicationItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const applicationService = {
  async submit(payload: FormData): Promise<ApplicationItem> {
    const res = await apiClient.post<ApiResponse<ApplicationItem>>(API_ENDPOINTS.APPLICATIONS, payload);
    return res.data.data;
  },

  async list(params?: Record<string, string | number>): Promise<ApplicationItem[]> {
    const res = await apiClient.get<ApiResponse<ApplicationItem[]>>(API_ENDPOINTS.APPLICATIONS, { params });
    return res.data.data;
  },

  async updateStatus(
    id: string,
    payload: { status: 'pending' | 'approved' | 'rejected'; reviewRemarks?: string; provisionUser?: boolean },
  ): Promise<{ application: ApplicationItem; provisionedCredentials?: { scoutId: string; email: string; tempPassword?: string } }> {
    const res = await apiClient.patch<
      ApiResponse<{
        application: ApplicationItem;
        provisionedCredentials?: { scoutId: string; email: string; tempPassword?: string };
      }>
    >(`${API_ENDPOINTS.APPLICATIONS}/${id}/status`, payload);
    return res.data.data;
  },
};
