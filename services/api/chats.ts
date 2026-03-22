// services/api/chats.ts
import apiClient from './client';
import { Chat, User } from '../../types';

export interface CreateDialogPayload {
  type: 'dialog';
  target_user_id: string;
}

export interface CreateGroupPayload {
  type: 'group';
  name: string;
  member_ids: string[];
  avatar_url?: string;
}

export type CreateChatPayload = CreateDialogPayload | CreateGroupPayload;

export const chatsApi = {
  getChats: async (skip = 0, limit = 20): Promise<Chat[]> => {
    const response = await apiClient.get<Chat[]>('/chats/', { params: { skip, limit } });
    return response.data;
  },

  createChat: async (payload: CreateChatPayload): Promise<Chat> => {
    const response = await apiClient.post<Chat>('/chats/', payload);
    return response.data;
  },

  getChatById: async (chatId: string): Promise<Chat> => {
    const response = await apiClient.get<Chat>(`/chats/${chatId}`);
    return response.data;
  },

  // Добавить участников в группу
  addMembers: async (chatId: string, userIds: string[]): Promise<Chat> => {
    const response = await apiClient.post<Chat>(`/chats/${chatId}/members`, { user_ids: userIds });
    return response.data;
  },

  // Удалить участника из группы
  removeMember: async (chatId: string, userId: string): Promise<void> => {
    await apiClient.delete(`/chats/${chatId}/members/${userId}`);
  },

  // Выйти из группы
  leaveGroup: async (chatId: string): Promise<void> => {
    await apiClient.post(`/chats/${chatId}/leave`);
  },

  // Обновить название/аватар группы
  updateGroup: async (chatId: string, data: { name?: string; avatar_url?: string }): Promise<Chat> => {
    const response = await apiClient.put<Chat>(`/chats/${chatId}`, data);
    return response.data;
  },

  // Получить участников чата
  getMembers: async (chatId: string): Promise<User[]> => {
    const response = await apiClient.get<User[]>(`/chats/${chatId}/members`);
    return response.data;
  },
};