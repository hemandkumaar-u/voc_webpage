import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse, PaginationMeta } from '../types/api.types';
import type { EventItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const eventService = {
  async list(params?: Record<string, string | number>): Promise<{ items: EventItem[]; meta?: PaginationMeta }> {
    const res = await apiClient.get<ApiResponse<EventItem[]>>(API_ENDPOINTS.EVENTS, { params });
    return { items: res.data.data, meta: res.data.meta };
  },

  async getById(id: string): Promise<EventItem> {
    const res = await apiClient.get<ApiResponse<EventItem>>(`${API_ENDPOINTS.EVENTS}/${id}`);
    return res.data.data;
  },

  async register(id: string): Promise<void> {
    await apiClient.post(`${API_ENDPOINTS.EVENTS}/${id}/register`);
  },

  async unregister(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.EVENTS}/${id}/register`);
  },

  async create(payload: Record<string, unknown> | FormData): Promise<EventItem> {
    const res = await apiClient.post<ApiResponse<EventItem>>(API_ENDPOINTS.EVENTS, payload);
    return res.data.data;
  },

  async update(id: string, payload: Record<string, unknown> | FormData): Promise<EventItem> {
    const res = await apiClient.patch<ApiResponse<EventItem>>(`${API_ENDPOINTS.EVENTS}/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.EVENTS}/${id}`);
  },
};
