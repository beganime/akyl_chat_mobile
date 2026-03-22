import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import { SERVERS, selectBestServer } from '../../config/servers';

export const SECURE_TOKEN_KEY = 'akyl_access_token';

const PROXY_BASE = 'http://localhost:8090';

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(SECURE_TOKEN_KEY);
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(SECURE_TOKEN_KEY);
}

let _apiBase: string = SERVERS[0].apiBase;
let _wsBase: string = SERVERS[0].wsBase;

export function getActiveApiBase(): string { return _apiBase; }
export function getActiveWsBase(): string { return _wsBase; }

/**
 * На вебе переводим прямой URL в прокси-путь.
 * akyl-cheshmesi.online/api/v1 → localhost:8090/tkm/api/v1
 * akyl-cheshmesi.ru/api/v1    → localhost:8090/ru/api/v1
 */
function toProxyUrl(apiBase: string): string {
  if (Platform.OS !== 'web') return apiBase;
  if (apiBase.includes('akyl-cheshmesi.online')) return `${PROXY_BASE}/tkm/api/v1`;
  if (apiBase.includes('akyl-cheshmesi.ru')) return `${PROXY_BASE}/ru/api/v1`;
  return apiBase; // кастомный сервер — используем как есть
}

function toProxyWs(wsBase: string): string {
  if (Platform.OS !== 'web') return wsBase;
  if (wsBase.includes('akyl-cheshmesi.online')) return `ws://localhost:8090/tkm/api/v1`;
  if (wsBase.includes('akyl-cheshmesi.ru')) return `ws://localhost:8090/ru/api/v1`;
  return wsBase;
}

export function applyServerConfig(apiBase: string, wsBase: string): void {
  _apiBase = Platform.OS === 'web' ? toProxyUrl(apiBase) : apiBase;
  _wsBase = Platform.OS === 'web' ? toProxyWs(wsBase) : wsBase;
  apiClient.defaults.baseURL = _apiBase;
  console.log(`[Client] Server → ${_apiBase}`);
}

export async function initServerSelection(): Promise<void> {
  try {
    const best = await selectBestServer();
    applyServerConfig(best.apiBase, best.wsBase);
  } catch (e) {
    console.error('[Client] initServerSelection error:', e);
  }
}

async function tryFallbackServer(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const idx = SERVERS.findIndex(s => s.apiBase === _apiBase);
  const next = SERVERS[idx + 1];
  if (!next) return false;
  applyServerConfig(next.apiBase, next.wsBase);
  return true;
}

const apiClient: AxiosInstance = axios.create({
  baseURL: _apiBase,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getToken();
    if (token && config.headers) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as any;

    if (error.response?.status === 401) {
      if (Platform.OS === 'web') localStorage.removeItem(SECURE_TOKEN_KEY);
      else {
        const SecureStore = await import('expo-secure-store');
        await SecureStore.deleteItemAsync(SECURE_TOKEN_KEY);
      }
      return Promise.reject(error);
    }

    if (!error.response && !config?._retried) {
      config._retried = true;
      const switched = await tryFallbackServer();
      if (switched) return apiClient(config);
    }

    return Promise.reject(error);
  }
);

export default apiClient;