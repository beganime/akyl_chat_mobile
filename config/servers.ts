import { Platform } from 'react-native';

export interface ServerConfig {
  name: string;
  apiBase: string;
  wsBase: string;
  priority: number;
}

/**
 * На WEB все запросы идут через локальный прокси (proxy-server.js).
 * Это нужно из-за CORS — браузер блокирует прямые запросы к серверам.
 *
 * Запуск прокси: node proxy-server.js  (порт 8090)
 * Запуск веба:   npx expo start --web
 * Или вместе:    npm run web
 */

const PROXY_BASE = 'http://localhost:8090';

// Прямые URL серверов (только для мобильных)
export const DIRECT_SERVERS = {
  TKM: {
    apiBase: 'https://akyl-cheshmesi.online/api/v1',
    wsBase: 'wss://akyl-cheshmesi.online/api/v1',
  },
  RU: {
    apiBase: 'https://akyl-cheshmesi.ru/api/v1',
    wsBase: 'wss://akyl-cheshmesi.ru/api/v1',
  },
};

function buildServers(): ServerConfig[] {
  if (Platform.OS === 'web') {
    // На вебе всегда через прокси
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
      apiBase: DIRECT_SERVERS.TKM.apiBase,
      wsBase: DIRECT_SERVERS.TKM.wsBase,
      priority: 1,
    },
    {
      name: 'RU',
      apiBase: DIRECT_SERVERS.RU.apiBase,
      wsBase: DIRECT_SERVERS.RU.wsBase,
      priority: 2,
    },
  ];
}

export const SERVERS: ServerConfig[] = buildServers();

/**
 * Проверяет доступность прокси на вебе или сервера на мобильном.
 * На вебе проверяем сам прокси, а не удалённый сервер.
 */
async function checkServer(server: ServerConfig): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);

    let healthUrl: string;
    if (Platform.OS === 'web') {
      // Проверяем прокси — он должен быть запущен локально
      const isRU = server.apiBase.includes('/ru/');
      healthUrl = isRU ? `${PROXY_BASE}/ru/health` : `${PROXY_BASE}/tkm/health`;
    } else {
      healthUrl = server.apiBase.replace('/api/v1', '') + '/health';
    }

    const res = await fetch(healthUrl, { method: 'GET', signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export async function selectBestServer(): Promise<ServerConfig> {
  // На вебе: читаем выбор пользователя из serverStore
  // Проверяем прокси — если не запущен, возвращаем сервер но предупреждаем
  if (Platform.OS === 'web') {
    try {
      const { useServerStore } = await import('../store/serverStore');
      const state = useServerStore.getState();
      const active = state.getActiveServer();
      const serverConfig: ServerConfig = {
        name: active.name,
        apiBase: active.apiBase,
        wsBase: active.wsBase,
        priority: active.priority,
      };

      // Проверяем прокси
      const proxyOk = await checkServer(serverConfig);
      if (!proxyOk) {
        console.warn(
          '[Server] ⚠️ Прокси недоступен! Запустите: node proxy-server.js\n' +
          '         Или используйте: npm run web (запускает прокси автоматически)'
        );
      } else {
        console.log(`[Server] Web прокси → ${active.name} (${active.apiBase})`);
      }

      return serverConfig;
    } catch {
      return SERVERS[0];
    }
  }

  // На мобильном: проверяем сохранённый сервер, потом авто-выбор
  try {
    const { useServerStore } = await import('../store/serverStore');
    const state = useServerStore.getState();
    const active = state.getActiveServer();
    const cfg: ServerConfig = {
      name: active.name, apiBase: active.apiBase,
      wsBase: active.wsBase, priority: active.priority,
    };
    const ok = await checkServer(cfg);
    if (ok) {
      console.log(`[Server] Используем сохранённый: ${active.name}`);
      return cfg;
    }
    console.log(`[Server] ${active.name} недоступен, ищем другой...`);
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
  }

  console.warn('[Server] Все недоступны, используем TKM по умолчанию');
  return SERVERS[0];
}