import apiClient from './client';
import { Chat } from '../../types';

export interface CreateChatPayload {
  type?: string;
  target_user_id: string;   // UUID строка
}

export const chatsApi = {
  getChats: async (skip = 0, limit = 20): Promise<Chat[]> => {
    const response = await apiClient.get<Chat[]>('/chats/', {
      params: { skip, limit },
    });
    return response.data;
  },

  createChat: async (payload: CreateChatPayload): Promise<Chat> => {
    const response = await apiClient.post<Chat>('/chats/', {
      type: 'dialog',
      target_user_id: payload.target_user_id,
    });
    return response.data;
  },

  getChatById: async (chatId: string): Promise<Chat> => {
    const response = await apiClient.get<Chat>(`/chats/${chatId}`);
    return response.data;
  },
};