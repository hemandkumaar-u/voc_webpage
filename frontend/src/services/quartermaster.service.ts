import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { EquipmentItem, EquipmentLoanItem } from '../types/domain.types';
import { apiClient } from './api.service';

export const quartermasterService = {
  async listItems(category?: string): Promise<EquipmentItem[]> {
    const res = await apiClient.get<ApiResponse<EquipmentItem[]>>(API_ENDPOINTS.QM_ITEMS, {
      params: category ? { category } : undefined,
    });
    return res.data.data;
  },

  async createItem(payload: Partial<EquipmentItem>): Promise<EquipmentItem> {
    const res = await apiClient.post<ApiResponse<EquipmentItem>>(API_ENDPOINTS.QM_ITEMS, payload);
    return res.data.data;
  },

  async requestLoan(payload: { item: string; quantity: number; purpose: string; dueDate: string }): Promise<EquipmentLoanItem> {
    const res = await apiClient.post<ApiResponse<EquipmentLoanItem>>(API_ENDPOINTS.QM_LOANS, payload);
    return res.data.data;
  },

  async getMyLoans(): Promise<EquipmentLoanItem[]> {
    const res = await apiClient.get<ApiResponse<EquipmentLoanItem[]>>(API_ENDPOINTS.QM_MY_LOANS);
    return res.data.data;
  },

  async listAllLoans(): Promise<EquipmentLoanItem[]> {
    const res = await apiClient.get<ApiResponse<EquipmentLoanItem[]>>(API_ENDPOINTS.QM_LOANS);
    return res.data.data;
  },

  async updateLoanStatus(id: string, status: 'requested' | 'issued' | 'returned', remarks?: string): Promise<EquipmentLoanItem> {
    const res = await apiClient.patch<ApiResponse<EquipmentLoanItem>>(
      `${API_ENDPOINTS.QM_LOANS}/${id}/status`,
      { status, remarks },
    );
    return res.data.data;
  },
};
