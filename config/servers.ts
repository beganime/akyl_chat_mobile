import { Platform } from 'react-native';

export interface ServerConfig {
  name: string;
  apiBase: string;
  wsBase: string;
  priority: number;
}

const PROXY_BASE = 'http://localhost:8090';

function buildServers(): ServerConfig[] {
  if (Platform.OS === 'web') {
    return [
      {
        name: 'RU',
        apiBase: `${PROXY_BASE}/ru/api/v1`,
        wsBase: `ws://localhost:8090/ru/api/v1`,
        priority: 1,
      },
    ];
  }

  return [
    {
      name: 'RU',
      apiBase: 'https://akyl-cheshmesi.ru/api/v1',
      wsBase: 'wss://akyl-cheshmesi.ru/api/v1',
      priority: 1,
    },
  ];
}

export const SERVERS: ServerConfig[] = buildServers();

const HEALTH_CHECK_TIMEOUT = 5000;

async function checkServer(server: ServerConfig): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT);

    let healthUrl: string;
    if (Platform.OS === 'web') {
      healthUrl = `${PROXY_BASE}/ru/health`;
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
  const server = SERVERS[0];
  const isAvailable = await checkServer(server);
  if (isAvailable) {
    console.log(`[Server] Подключён: ${server.name} (${server.apiBase})`);
    return server;
  }
  console.warn('[Server] Сервер недоступен, используем по умолчанию');
  return server;
}