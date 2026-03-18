import apiClient from './client';
import { Message } from '../../types';

export interface SendMessagePayload {
  text?: string;
  attachment?: {
    type: 'image' | 'video' | 'file';
    url: string;
    filename?: string;
  };
}

export const messagesApi = {
  getMessages: async (
    chatId: string,
    skip = 0,
    limit = 30
  ): Promise<Message[]> => {
    const response = await apiClient.get<Message[]>(
      `/chats/${chatId}/messages`,
      { params: { skip, limit } }
    );
    return response.data.map((m) => ({
      ...m,
      content: m.text ?? m.content,
    }));
  },

  sendMessage: async (
    chatId: string,
    payload: SendMessagePayload
  ): Promise<Message> => {
    const response = await apiClient.post<Message>(
      `/chats/${chatId}/messages`,
      payload
    );
    return {
      ...response.data,
      content: response.data.text ?? response.data.content,
    };
  },
};