import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { SECURE_TOKEN_KEY } from '../services/api/client';
import { getActiveWsBase, applyServerConfig } from '../services/api/client';
import { WSNewMessage, WSMessageAck, WSSendMessage } from '../types';

type IncomingEvent = WSNewMessage | WSMessageAck | { action: string; [key: string]: any };

interface Options {
  onNewMessage?: (event: WSNewMessage) => void;
  onMessageAck?: (event: WSMessageAck) => void;
  onConnected?: () => void;
  onDisconnected?: () => void;
}

const BACKOFF_DELAYS = [1000, 2000, 5000, 10000, 30000];

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(SECURE_TOKEN_KEY);
  }
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(SECURE_TOKEN_KEY);
}

export function useChatWebSocket(chatId: string, options: Options) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);
  const isManuallyClosedRef = useRef(false);
  const optionsRef = useRef(options);

  useEffect(() => { optionsRef.current = options; });

  const clearReconnectTimer = () => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  };

  const connect = useCallback(async () => {
    if (!isMountedRef.current) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const token = await getToken();
    if (!token) return;

    // Close stale socket
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }

    const wsBase = getActiveWsBase();
    const url = `${wsBase}/ws/chat?token=${token}`;
    console.log(`[WS] Подключение: ${url}`);

    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch (e) {
      console.warn('[WS] Не удалось создать WebSocket:', e);
      scheduleReconnect();
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      if (!isMountedRef.current) return;
      console.log(`[WS] Подключён (chat: ${chatId})`);
      reconnectAttemptRef.current = 0;
      optionsRef.current.onConnected?.();
    };

    ws.onmessage = (event) => {
      if (!isMountedRef.current) return;
      try {
        const data: IncomingEvent = JSON.parse(event.data);

        if (data.action === 'new_message') {
          const normalized: WSNewMessage = {
            action: 'new_message',
            message: {
              id: data.message_id ?? data.message?.id ?? '',
              chat_id: data.chat_id ?? data.message?.chat_id ?? chatId,
              sender_id: data.sender_id ?? data.message?.sender_id ?? '',
              text: data.text ?? data.message?.text,
              content: data.text ?? data.message?.text,
              created_at: data.created_at ?? data.message?.created_at ?? '',
              status: 'delivered' as const,
              attachment: data.attachment ?? data.message?.attachment,
            },
          };
          optionsRef.current.onNewMessage?.(normalized);
        } else if (data.action === 'message_ack') {
          optionsRef.current.onMessageAck?.(data as WSMessageAck);
        }
      } catch (e) {
        console.warn('[WS] Ошибка парсинга:', event.data);
      }
    };

    ws.onerror = () => {
      console.warn('[WS] Ошибка соединения');
    };

    ws.onclose = (event) => {
      if (!isMountedRef.current || isManuallyClosedRef.current) return;
      console.log(`[WS] Закрыто (code: ${event.code})`);
      optionsRef.current.onDisconnected?.();
      scheduleReconnect();
    };
  }, [chatId]);

  // Exposed as stable ref so it doesn't cause re-renders
  const scheduleReconnect = useCallback(() => {
    clearReconnectTimer();
    const attempt = reconnectAttemptRef.current;
    const delay = BACKOFF_DELAYS[Math.min(attempt, BACKOFF_DELAYS.length - 1)];
    console.log(`[WS] Переподключение через ${delay}ms (попытка ${attempt + 1})`);
    reconnectTimerRef.current = setTimeout(() => {
      if (!isMountedRef.current || isManuallyClosedRef.current) return;
      reconnectAttemptRef.current += 1;
      connect();
    }, delay);
  }, [connect]);

  const sendMessage = useCallback((payload: WSSendMessage): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    console.warn('[WS] Сокет не готов — сообщение в очереди оптимистично');
    return false;
  }, []);

  const isConnected = useCallback(() => {
    return wsRef.current?.readyState === WebSocket.OPEN;
  }, []);

  // Subscribe to serverStore changes → reconnect on server switch
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    (async () => {
      try {
        const { useServerStore } = await import('../store/serverStore');
        unsubscribe = useServerStore.subscribe((state) => {
          const server = state.getActiveServer();
          // Update api client's wsBase silently
          applyServerConfig(server.apiBase, server.wsBase);
          // Force reconnect
          if (wsRef.current) {
            isManuallyClosedRef.current = true;
            wsRef.current.onclose = null;
            wsRef.current.close();
            wsRef.current = null;
          }
          isManuallyClosedRef.current = false;
          reconnectAttemptRef.current = 0;
          connect();
        });
      } catch {}
    })();
    return () => unsubscribe?.();
  }, [connect]);

  useEffect(() => {
    isMountedRef.current = true;
    isManuallyClosedRef.current = false;
    connect();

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