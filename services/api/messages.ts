import apiClient from './client';
import { Message } from '../../types';

export const messagesApi = {
  // GET /chats/{chat_id}/messages — это есть на сервере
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

  // HTTP отправки нет на сервере — только через WS
  // Этот метод оставляем как заглушку чтобы не ломать импорты
  sendMessage: async (
    _chatId: string,
    _payload: { text?: string; attachment?: any }
  ): Promise<Message> => {
    throw new Error('HTTP отправка не поддерживается — используй WebSocket');
  },
};