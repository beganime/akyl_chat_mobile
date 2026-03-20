import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import { SERVERS, selectBestServer } from '../../config/servers';

export const SECURE_TOKEN_KEY = 'akyl_access_token';

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(SECURE_TOKEN_KEY);
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(SECURE_TOKEN_KEY);
}

// Active server state — mutated by initServerSelection and applyServerConfig
let _apiBase: string = SERVERS[0].apiBase;
let _wsBase: string = SERVERS[0].wsBase;

export function getActiveApiBase(): string { return _apiBase; }
export function getActiveWsBase(): string { return _wsBase; }

/**
 * Called when user switches server in UI or on startup.
 * Re-points axios baseURL immediately.
 */
export function applyServerConfig(apiBase: string, wsBase: string): void {
  _apiBase = apiBase;
  _wsBase = wsBase;
  apiClient.defaults.baseURL = apiBase;
  console.log(`[Client] Server → ${apiBase}`);
}

/**
 * Called once at app startup.
 */
export async function initServerSelection(): Promise<void> {
  try {
    const best = await selectBestServer();
    applyServerConfig(best.apiBase, best.wsBase);
  } catch (e) {
    console.error('[Client] initServerSelection error:', e);
  }
}

// Fallback to next server on network error
async function tryFallbackServer(): Promise<boolean> {
  if (Platform.OS === 'web') return false; // no fallback on web without proxy
  const idx = SERVERS.findIndex(s => s.apiBase === _apiBase);
  const next = SERVERS[idx + 1];
  if (!next) return false;
  applyServerConfig(next.apiBase, next.wsBase);
  return true;
}

// ── Axios instance ─────────────────────────────────────────────────────────────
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