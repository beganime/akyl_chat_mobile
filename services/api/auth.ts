import apiClient from './client';
import { AuthTokens, User } from '../../types';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  password: string;
  name: string;
}

export const authApi = {
  // POST /auth/login/access-token — x-www-form-urlencoded
  login: async (payload: LoginPayload): Promise<AuthTokens> => {
    const params = new URLSearchParams();
    params.append('username', payload.username);
    params.append('password', payload.password);

    const response = await apiClient.post<AuthTokens>(
      '/auth/login/access-token',
      params.toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    return response.data;
  },

  // POST /users/register — JSON
  register: async (payload: RegisterPayload): Promise<User> => {
    const response = await apiClient.post<User>('/users/register', payload);
    return response.data;
  },

  // GET /users/me
  getMe: async (): Promise<User> => {
    const response = await apiClient.get<User>('/users/me');
    return response.data;
  },
};