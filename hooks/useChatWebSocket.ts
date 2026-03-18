import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { SECURE_TOKEN_KEY, getActiveWsBase } from '../services/api/client';
import { WSNewMessage, WSMessageAck, WSSendMessage } from '../types';

type IncomingEvent = WSNewMessage | WSMessageAck | { action: string; [key: string]: any };

interface Options {
  onNewMessage?: (event: WSNewMessage) => void;
  onMessageAck?: (event: WSMessageAck) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
}

// Задержки переподключения: 1с, 2с, 5с, 10с, 30с — потом держим 30с
const BACKOFF_DELAYS = [1000, 2000, 5000, 10000, 30000];

export function useChatWebSocket(chatId: string, options: Options) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const isManuallyClosedRef = useRef(false);
  const optionsRef = useRef(options);

  // Всегда держим свежие колбэки без пересоздания соединения
  useEffect(() => {
    optionsRef.current = options;
  });

  const clearReconnectTimer = () => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  };

  const connect = useCallback(async () => {
    if (!isMountedRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const token = await SecureStore.getItemAsync(SECURE_TOKEN_KEY);
    if (!token) return;

    // Закрываем старое соединение если есть
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }

    const url = `${getActiveWsBase()}/ws/chat?token=${token}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!isMountedRef.current) return;
      console.log(`[WS] Подключён (chatId: ${chatId})`);
      reconnectAttemptRef.current = 0;
      optionsRef.current.onConnected?.();
    };

    ws.onmessage = (event) => {
      if (!isMountedRef.current) return;
      try {
        const data: IncomingEvent = JSON.parse(event.data);

        if (data.action === 'new_message') {
          optionsRef.current.onNewMessage?.(data as WSNewMessage);
        } else if (data.action === 'message_ack') {
          optionsRef.current.onMessageAck?.(data as WSMessageAck);
        }
      } catch (e) {
        console.warn('[WS] Не удалось распарсить сообщение:', event.data);
      }
    };

    ws.onerror = (e) => {
      console.warn('[WS] Ошибка:', e);
    };

    ws.onclose = (event) => {
      if (!isMountedRef.current) return;
      if (isManuallyClosedRef.current) return;

      console.log(`[WS] Соединение закрыто (code: ${event.code}). Переподключение...`);
      optionsRef.current.onDisconnected?.();
      scheduleReconnect();
    };
  }, [chatId]);

  const scheduleReconnect = useCallback(() => {
    clearReconnectTimer();
    const attempt = reconnectAttemptRef.current;
    const delay = BACKOFF_DELAYS[Math.min(attempt, BACKOFF_DELAYS.length - 1)];

    console.log(`[WS] Попытка ${attempt + 1}, задержка ${delay}ms`);

    reconnectTimerRef.current = setTimeout(() => {
      if (!isMountedRef.current || isManuallyClosedRef.current) return;
      reconnectAttemptRef.current += 1;
      connect();
    }, delay);
  }, [connect]);

  // Отправка сообщения через сокет
  const sendMessage = useCallback((payload: WSSendMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    console.warn('[WS] Сокет не подключён, сообщение не отправлено');
    return false;
  }, []);

  // Проверка состояния соединения
  const isConnected = useCallback(() => {
    return wsRef.current?.readyState === WebSocket.OPEN;
  }, []);

  // ─── Жизненный цикл ───────────────────────────────────────────

  useEffect(() => {
    isMountedRef.current = true;
    isManuallyClosedRef.current = false;
    connect();

    // Переподключаемся когда приложение выходит из фона
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        if (wsRef.current?.readyState !== WebSocket.OPEN) {
          reconnectAttemptRef.current = 0;
          connect();
        }
      }
    };
    const sub = AppState.addEventListener('change', handleAppState);

    return () => {
      isMountedRef.current = false;
      isManuallyClosedRef.current = true;
      clearReconnectTimer();
      sub.remove();
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [connect]);

  return { sendMessage, isConnected };
}