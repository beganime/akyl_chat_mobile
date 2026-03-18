import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import { ServerConfig, SERVERS, selectBestServer } from '../../config/servers';

export const SECURE_TOKEN_KEY = 'akyl_access_token';

// Платформо-зависимое хранилище токена
async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(SECURE_TOKEN_KEY);
  }
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(SECURE_TOKEN_KEY);
}

let activeServer: ServerConfig = SERVERS[0];

export function getActiveApiBase(): string { return activeServer.apiBase; }
export function getActiveWsBase(): string { return activeServer.wsBase; }

export async function initServerSelection(): Promise<void> {
  try {
    activeServer = await selectBestServer();
    apiClient.defaults.baseURL = activeServer.apiBase;
    console.log(`[Client] API направлен на: ${activeServer.apiBase}`);
  } catch (e) {
    console.error('[Client] Ошибка выбора сервера:', e);
  }
}

async function tryFallbackServer(): Promise<boolean> {
  const currentIndex = SERVERS.findIndex((s) => s.name === activeServer.name);
  const nextIndex = currentIndex + 1;
  if (nextIndex >= SERVERS.length) return false;
  activeServer = SERVERS[nextIndex];
  apiClient.defaults.baseURL = activeServer.apiBase;
  console.log(`[Client] Переключились на: ${activeServer.name}`);
  return true;
}

const apiClient: AxiosInstance = axios.create({
  baseURL: activeServer.apiBase,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as any;
    if (error.response?.status === 401) {
      if (Platform.OS === 'web') {
        localStorage.removeItem(SECURE_TOKEN_KEY);
      } else {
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