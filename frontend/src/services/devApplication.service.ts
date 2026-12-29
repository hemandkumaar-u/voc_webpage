import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { DevApplicationItem, DevScoutStatus, TeamCategory, TeamMemberItem } from '../types/domain.types';
import { apiClient } from './api.service';

export interface DevApplicationPayload {
  fullName: string;
  email: string;
  phone: string;
  scoutStatus: DevScoutStatus;
  scoutIdOrBatch?: string;
  categories: TeamCategory[];
  skills: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  availability?: string;
  motivation: string;
  experience?: string;
  turnstileToken?: string;
  website?: string;
}

export const devApplicationService = {
  async submit(payload: DevApplicationPayload): Promise<DevApplicationItem> {
    const res = await apiClient.post<ApiResponse<DevApplicationItem>>(
      API_ENDPOINTS.DEV_APPLICATIONS,
      payload,
    );
    return res.data.data;
  },

  async list(params?: { status?: string; limit?: number }): Promise<DevApplicationItem[]> {
    const res = await apiClient.get<ApiResponse<DevApplicationItem[]>>(
      API_ENDPOINTS.DEV_APPLICATIONS,
      { params },
    );
    return res.data.data;
  },

  async updateStatus(
    id: string,
    payload: { status: 'pending' | 'approved' | 'rejected'; reviewRemarks?: string; addToTeam?: boolean },
  ): Promise<{ application: DevApplicationItem; provisionedMember: TeamMemberItem | null }> {
    const res = await apiClient.patch<
      ApiResponse<{ application: DevApplicationItem; provisionedMember: TeamMemberItem | null }>
    >(`${API_ENDPOINTS.DEV_APPLICATIONS}/${id}/status`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.DEV_APPLICATIONS}/${id}`);
  },
};
