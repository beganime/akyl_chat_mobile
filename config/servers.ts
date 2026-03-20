import { Platform } from 'react-native';

export interface ServerConfig {
  name: string;
  apiBase: string;
  wsBase: string;
  priority: number;
}

// Прокси URL для браузера — используется ТОЛЬКО если прокси запущен
// Запуск: node proxy-server.js
const PROXY_BASE = 'http://localhost:8090';

function buildServers(): ServerConfig[] {
  if (Platform.OS === 'web') {
    return [
      {
        name: 'TKM',
        apiBase: `${PROXY_BASE}/tkm/api/v1`,
        wsBase: `ws://localhost:8090/tkm/api/v1`,
        priority: 1,
      },
      {
        name: 'RU',
        apiBase: `${PROXY_BASE}/ru/api/v1`,
        wsBase: `ws://localhost:8090/ru/api/v1`,
        priority: 2,
      },
    ];
  }
  return [
    {
      name: 'TKM',
      apiBase: 'https://akyl-cheshmesi.online/api/v1',
      wsBase: 'wss://akyl-cheshmesi.online/api/v1',
      priority: 1,
    },
    {
      name: 'RU',
      apiBase: 'https://akyl-cheshmesi.ru/api/v1',
      wsBase: 'wss://akyl-cheshmesi.ru/api/v1',
      priority: 2,
    },
  ];
}

export const SERVERS: ServerConfig[] = buildServers();

async function checkServer(server: ServerConfig): Promise<boolean> {
  // На вебе без запущенного прокси health-check всегда падает —
  // просто возвращаем true для первого сервера (прокси должен быть запущен)
  if (Platform.OS === 'web') return true;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const healthUrl = server.apiBase.replace('/api/v1', '') + '/health';
    const res = await fetch(healthUrl, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function selectBestServer(): Promise<ServerConfig> {
  // На вебе: читаем выбор пользователя из serverStore, не делаем health check
  if (Platform.OS === 'web') {
    try {
      const { useServerStore } = await import('../store/serverStore');
      const state = useServerStore.getState();
      const active = state.getActiveServer();
      console.log(`[Server] Web — используем сервер: ${active.name} (${active.apiBase})`);
      return {
        name: active.name,
        apiBase: active.apiBase,
        wsBase: active.wsBase,
        priority: active.priority,
      };
    } catch {
      console.log('[Server] Web — используем TKM по умолчанию');
      return SERVERS[0];
    }
  }

  // На мобильном: проверяем сохранённый сервер, затем авто-выбор
  try {
    const { useServerStore } = await import('../store/serverStore');
    const state = useServerStore.getState();
    const active = state.getActiveServer();
    const ok = await checkServer({
      name: active.name, apiBase: active.apiBase,
      wsBase: active.wsBase, priority: active.priority,
    });
    if (ok) {
      console.log(`[Server] Используем сохранённый: ${active.name}`);
      return { name: active.name, apiBase: active.apiBase, wsBase: active.wsBase, priority: active.priority };
    }
    console.log(`[Server] Сохранённый ${active.name} недоступен, ищем лучший...`);
  } catch {}

  for (const server of SERVERS) {
    const ok = await checkServer(server);
    if (ok) {
      console.log(`[Server] Авто-выбран: ${server.name}`);
      try {
        const { useServerStore } = await import('../store/serverStore');
        useServerStore.getState().setActiveServer(server.name.toLowerCase());
      } catch {}
      return server;
    }
    console.log(`[Server] Недоступен: ${server.name}`);
  }

  console.warn('[Server] Все недоступны, используем TKM');
  return SERVERS[0];
}