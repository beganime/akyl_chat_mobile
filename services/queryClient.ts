// services/queryClient.ts
// Централизованная настройка React Query с агрессивным кэшем

import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Данные считаются свежими 2 минуты — не делаем лишних запросов
      staleTime: 1000 * 60 * 2,
      // Держим в памяти 30 минут после размонтирования
      gcTime: 1000 * 60 * 30,
      // 2 повтора при ошибке
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      // Не рефетчить при каждом фокусе (мешает UX)
      refetchOnWindowFocus: false,
      // Рефетчить при восстановлении соединения
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 1,
    },
  },
});