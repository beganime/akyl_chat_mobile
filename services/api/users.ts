import apiClient from './client';
import { User } from '../../types';

export const usersApi = {
  // GET /search/?q=...
  searchUsers: async (query: string): Promise<User[]> => {
    const response = await apiClient.get<User[]>('/search/', {
      params: { q: query },
    });
    return response.data;
  },

  // GET /users/{user_id}
  getUserById: async (userId: number): Promise<User> => {
    const response = await apiClient.get<User>(`/users/${userId}`);
    return response.data;
  },

  // GET /users/me
  getMe: async (): Promise<User> => {
    const response = await apiClient.get<User>('/users/me');
    return response.data;
  },
};