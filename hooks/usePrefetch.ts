// hooks/usePrefetch.ts
// Фоновые запросы — загружаем данные заранее до того как юзер их откроет

import { useEffect, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { queryClient } from '../services/queryClient';
import { chatsApi } from '../services/api/chats';
import { usersApi } from '../services/api/users';
import { messagesApi } from '../services/api/messages';
import { useAuthStore } from '../store/authStore';

// Prefetch списка чатов
async function prefetchChats() {
  await queryClient.prefetchInfiniteQuery({
    queryKey: ['chats'],
    queryFn: () => chatsApi.getChats(0, 20),
    initialPageParam: 0,
    staleTime: 1000 * 60 * 2,
  });
}

// Prefetch профиля текущего пользователя
async function prefetchMe() {
  await queryClient.prefetchQuery({
    queryKey: ['me'],
    queryFn: () => usersApi.getMe(),
    staleTime: 1000 * 60 * 5,
  });
}

// Prefetch последних сообщений конкретного чата
export async function prefetchChatMessages(chatId: string) {
  await queryClient.prefetchQuery({
    queryKey: ['messages', chatId],
    queryFn: () => messagesApi.getMessages(chatId, 0, 30),
    staleTime: 1000 * 30, // 30 секунд для сообщений
  });
}

// Prefetch нескольких чатов сразу (топ-5)
async function prefetchTopChats() {
  const cached = queryClient.getQueryData<any>(['chats']);
  if (!cached) return;
  const chats = cached.pages?.[0] ?? [];
  const top5 = chats.slice(0, 5);

  await Promise.allSettled(
    top5.map((chat: any) => prefetchChatMessages(chat.id))
  );
}

// Главный хук — вызывается в App.tsx один раз
export function useBackgroundPrefetch() {
  const { isAuthenticated } = useAuthStore();

  const runPrefetch = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      // Запускаем параллельно
      await Promise.allSettled([
        prefetchChats(),
        prefetchMe(),
      ]);
      // После чатов грузим топ-5 переписок
      await prefetchTopChats();
    } catch {
      // Тихо — prefetch не должен ломать приложение
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Первый prefetch при монтировании
    const timer = setTimeout(runPrefetch, 500);

    // Повторный при возврате в приложение
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') runPrefetch();
    });

    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [isAuthenticated, runPrefetch]);
}

// Хук для prefetch при hover/press на элемент чата
export function useChatPrefetch() {
  const prefetch = useCallback((chatId: string) => {
    // Если данные уже есть и свежие — не делаем запрос
    const existing = queryClient.getQueryData(['messages', chatId]);
    if (existing) return;
    prefetchChatMessages(chatId);
  }, []);

  return { prefetch };
}