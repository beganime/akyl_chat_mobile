import { Platform } from 'react-native';

// Типы для экспорта
export type { AppDatabase } from './database';

let dbInstance: any = null;

export async function initDatabase(): Promise<void> {
  if (Platform.OS === 'web') {
    console.log('[DB] Web платформа — SQLite пропущен');
    return;
  }
  const { initNativeDatabase } = await import('./database');
  dbInstance = await initNativeDatabase();
}

export function getDb() {
  return dbInstance;
}