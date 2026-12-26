import { API_ENDPOINTS } from '../config/api.config';
import type { ApiResponse } from '../types/api.types';
import type { AuthPayload, AuthSessionItem, LoginRequest, RegisterRequest, UserProfile } from '../types/auth.types';
import { apiClient } from './api.service';

export const authService = {
  async login(payload: LoginRequest): Promise<AuthPayload> {
    const res = await apiClient.post<ApiResponse<AuthPayload>>(API_ENDPOINTS.AUTH_LOGIN, payload);
    return res.data.data;
  },

  async googleLogin(credential: string, role?: string): Promise<AuthPayload> {
    const res = await apiClient.post<ApiResponse<AuthPayload>>(API_ENDPOINTS.AUTH_GOOGLE, {
      credential,
      role,
    });
    return res.data.data;
  },

  async register(payload: RegisterRequest): Promise<AuthPayload> {
    const res = await apiClient.post<ApiResponse<AuthPayload>>(API_ENDPOINTS.AUTH_REGISTER, payload);
    return res.data.data;
  },

  async getMe(): Promise<UserProfile> {
    const res = await apiClient.get<ApiResponse<UserProfile>>(API_ENDPOINTS.AUTH_ME);
    return res.data.data;
  },

  async updateProfile(payload: Partial<UserProfile> | FormData): Promise<UserProfile> {
    const res = await apiClient.patch<ApiResponse<UserProfile>>(API_ENDPOINTS.USERS_PROFILE, payload);
    return res.data.data;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.patch(API_ENDPOINTS.AUTH_CHANGE_PASSWORD, { currentPassword, newPassword });
  },

  async logout(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH_LOGOUT);
  },

  async logoutAll(): Promise<void> {
    await apiClient.post(API_ENDPOINTS.AUTH_LOGOUT_ALL);
  },

  async listSessions(): Promise<AuthSessionItem[]> {
    const res = await apiClient.get<ApiResponse<AuthSessionItem[]>>(API_ENDPOINTS.AUTH_SESSIONS);
    return res.data.data;
  },

  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete(`${API_ENDPOINTS.AUTH_SESSIONS}/${sessionId}`);
  },
};
