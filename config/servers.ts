import { Platform } from 'react-native';

export interface ServerConfig {
  name: string;
  apiBase: string;
  wsBase: string;
  priority: number;
}

// Прокси URL для браузера (localhost)
const PROXY_BASE = 'http://localhost:8090';

function buildServers(): ServerConfig[] {
  if (Platform.OS === 'web') {
    // В браузере — идём через локальный прокси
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

  // На мобильном — напрямую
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

const HEALTH_CHECK_TIMEOUT = 5000;

async function checkServer(server: ServerConfig): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT);

    // Health URL зависит от платформы
    let healthUrl: string;
    if (Platform.OS === 'web') {
      // Через прокси — просто проверяем /health на проксированном пути
      healthUrl = server.name === 'TKM'
        ? `${PROXY_BASE}/tkm/health`
        : `${PROXY_BASE}/ru/health`;
    } else {
      healthUrl = server.apiBase.replace('/api/v1', '') + '/health';
    }

    const response = await fetch(healthUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}

export async function selectBestServer(): Promise<ServerConfig> {
  for (const server of SERVERS) {
    const isAvailable = await checkServer(server);
    if (isAvailable) {
      console.log(`[Server] Выбран: ${server.name} (${server.apiBase})`);
      return server;
    }
    console.log(`[Server] Недоступен: ${server.name}`);
  }
  console.warn('[Server] Все недоступны, используем TKM по умолчанию');
  return SERVERS[0];
}