import { AxiosError } from 'axios';
import { toast } from '../services/toast';

export function handleApiError(error: unknown, fallbackMessage?: string): string {
  if (error instanceof AxiosError) {
    // Ошибка от сервера с телом
    if (error.response?.data?.detail) {
      const detail = error.response.data.detail;
      const message = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
        ? detail.map((d: any) => d.msg).join(', ')
        : fallbackMessage ?? 'Произошла ошибка';
      return message;
    }

    // Сетевая ошибка
    if (!error.response) {
      return 'Нет соединения с сервером';
    }

    // HTTP статус коды
    switch (error.response.status) {
      case 400: return 'Неверный запрос';
      case 401: return 'Необходима авторизация';
      case 403: return 'Доступ запрещён';
      case 404: return 'Не найдено';
      case 422: return 'Ошибка валидации данных';
      case 429: return 'Слишком много запросов. Подождите';
      case 500: return 'Ошибка сервера. Попробуйте позже';
      case 503: return 'Сервер временно недоступен';
      default: return fallbackMessage ?? `Ошибка ${error.response.status}`;
    }
  }

  return fallbackMessage ?? 'Произошла неизвестная ошибка';
}

// Показывает toast и возвращает сообщение
export function showApiError(error: unknown, fallbackMessage?: string): string {
  const message = handleApiError(error, fallbackMessage);
  toast.error(message);
  return message;
}