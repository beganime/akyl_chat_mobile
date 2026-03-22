// store/messagesStore.ts
import { create } from 'zustand';
import { Message } from '../types';

interface MessagesState {
  messagesByChatId: Record<string, Message[]>;
  setMessages: (chatId: string, messages: Message[]) => void;
  prependMessages: (chatId: string, messages: Message[]) => void;
  addMessage: (chatId: string, message: Message) => void;
  updateMessage: (chatId: string, localId: string, updates: Partial<Message>) => void;
  removeMessage: (chatId: string, localId: string) => void;
  clearChat: (chatId: string) => void;
}

export const useMessagesStore = create<MessagesState>((set) => ({
  messagesByChatId: {},

  setMessages: (chatId, messages) =>
    set((s) => ({ messagesByChatId: { ...s.messagesByChatId, [chatId]: messages } })),

  prependMessages: (chatId, messages) =>
    set((s) => {
      const existing = s.messagesByChatId[chatId] ?? [];
      const existingIds = new Set(existing.map(m => m.id));
      const newMsgs = messages.filter(m => !existingIds.has(m.id));
      return {
        messagesByChatId: {
          ...s.messagesByChatId,
          [chatId]: [...newMsgs, ...existing],
        },
      };
    }),

  addMessage: (chatId, message) =>
    set((s) => {
      const existing = s.messagesByChatId[chatId] ?? [];
      if (message.local_id && existing.some(m => m.local_id === message.local_id)) {
        return s;
      }
      return {
        messagesByChatId: {
          ...s.messagesByChatId,
          [chatId]: [...existing, message],
        },
      };
    }),

  updateMessage: (chatId, localId, updates) =>
    set((s) => {
      const existing = s.messagesByChatId[chatId] ?? [];
      return {
        messagesByChatId: {
          ...s.messagesByChatId,
          [chatId]: existing.map(m =>
            m.local_id === localId ? { ...m, ...updates } : m
          ),
        },
      };
    }),

  removeMessage: (chatId, localId) =>
    set((s) => {
      const existing = s.messagesByChatId[chatId] ?? [];
      return {
        messagesByChatId: {
          ...s.messagesByChatId,
          [chatId]: existing.filter(m => m.local_id !== localId && m.id !== localId),
        },
      };
    }),

  clearChat: (chatId) =>
    set((s) => {
      const next = { ...s.messagesByChatId };
      delete next[chatId];
      return { messagesByChatId: next };
    }),
}));