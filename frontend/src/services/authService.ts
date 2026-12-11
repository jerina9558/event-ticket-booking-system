import { api } from './api';
import { ApiSuccessResponse, AuthResponse } from '../types';

export const authService = {
  async register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    const res = await api.post<ApiSuccessResponse<AuthResponse>>('/auth/register', payload);
    return res.data.data;
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const res = await api.post<ApiSuccessResponse<AuthResponse>>('/auth/login', payload);
    return res.data.data;
  },
};
