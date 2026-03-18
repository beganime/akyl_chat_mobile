import { create } from 'zustand';
import { Message } from '../types';

interface MessagesState {
  messagesByChatId: Record<string, Message[]>;  // string ключ

  setMessages: (chatId: string, messages: Message[]) => void;
  prependMessages: (chatId: string, messages: Message[]) => void;
  addMessage: (chatId: string, message: Message) => void;
  updateMessage: (chatId: string, localId: string, updates: Partial<Message>) => void;
  removeMessage: (chatId: string, localId: string) => void;
}

export const useMessagesStore = create<MessagesState>((set) => ({
  messagesByChatId: {},

  setMessages: (chatId, messages) =>
    set((state) => ({
      messagesByChatId: { ...state.messagesByChatId, [chatId]: messages },
    })),

  prependMessages: (chatId, messages) =>
    set((state) => {
      const existing = state.messagesByChatId[chatId] ?? [];
      const existingIds = new Set(existing.map((m) => m.id));
      const newMsgs = messages.filter((m) => !existingIds.has(m.id));
      return {
        messagesByChatId: {
          ...state.messagesByChatId,
          [chatId]: [...newMsgs, ...existing],
        },
      };
    }),

  addMessage: (chatId, message) =>
    set((state) => {
      const existing = state.messagesByChatId[chatId] ?? [];
      if (message.local_id && existing.some((m) => m.local_id === message.local_id)) {
        return state;
      }
      return {
        messagesByChatId: {
          ...state.messagesByChatId,
          [chatId]: [...existing, message],
        },
      };
    }),

  updateMessage: (chatId, localId, updates) =>
    set((state) => {
      const existing = state.messagesByChatId[chatId] ?? [];
      return {
        messagesByChatId: {
          ...state.messagesByChatId,
          [chatId]: existing.map((m) =>
            m.local_id === localId ? { ...m, ...updates } : m
          ),
        },
      };
    }),

  removeMessage: (chatId, localId) =>
    set((state) => {
      const existing = state.messagesByChatId[chatId] ?? [];
      return {
        messagesByChatId: {
          ...state.messagesByChatId,
          [chatId]: existing.filter((m) => m.local_id !== localId),
        },
      };
    }),
}));