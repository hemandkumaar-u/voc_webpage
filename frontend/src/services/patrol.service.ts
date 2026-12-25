import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { PatrolItem, PatrolMutationPayload, TroopLeadershipInfo } from '../types/domain.types';
import { apiClient } from './api.service';

export const patrolService = {
  async list(section?: string): Promise<PatrolItem[]> {
    const res = await apiClient.get<ApiResponse<PatrolItem[]>>(API_ENDPOINTS.PATROLS, {
      params: section ? { section } : undefined,
    });
    return res.data.data;
  },

  async getTroopLeadership(): Promise<TroopLeadershipInfo> {
    const res = await apiClient.get<ApiResponse<TroopLeadershipInfo>>(
      `${API_ENDPOINTS.PATROLS}/troop-leadership`,
    );
    return res.data.data;
  },

  async updateTroopLeadership(payload: {
    troopLeaderId?: string | null;
    troopLeaderName?: string;
    assistantTroopLeaderId?: string | null;
    assistantTroopLeaderName?: string;
  }): Promise<TroopLeadershipInfo> {
    const res = await apiClient.put<ApiResponse<TroopLeadershipInfo>>(
      `${API_ENDPOINTS.PATROLS}/troop-leadership`,
      payload,
    );
    return res.data.data;
  },

  async create(payload: PatrolMutationPayload): Promise<PatrolItem> {
    const res = await apiClient.post<ApiResponse<PatrolItem>>(API_ENDPOINTS.PATROLS, payload);
    return res.data.data;
  },

  async update(id: string, payload: Partial<PatrolMutationPayload>): Promise<PatrolItem> {
    const res = await apiClient.patch<ApiResponse<PatrolItem>>(
      `${API_ENDPOINTS.PATROLS}/${id}`,
      payload,
    );
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.PATROLS}/${id}`);
  },
};
