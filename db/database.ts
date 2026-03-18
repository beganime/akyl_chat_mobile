import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as schema from './schema';

export type AppDatabase = ReturnType<typeof drizzle>;

let _db: AppDatabase | null = null;

export async function initNativeDatabase(): Promise<AppDatabase> {
  const sqlite = SQLite.openDatabaseSync('akylchat.db');
  _db = drizzle(sqlite, { schema });

  sqlite.execSync(`
    PRAGMA journal_mode = WAL;

    DROP TABLE IF EXISTS messages;
    DROP TABLE IF EXISTS chats;
    DROP TABLE IF EXISTS users;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar_url TEXT,
      is_online INTEGER DEFAULT 0,
      last_seen TEXT
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL DEFAULT 'dialog',
      name TEXT,
      avatar_url TEXT,
      unread_count INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL,
      last_message_id TEXT,
      last_message_content TEXT,
      last_message_created_at TEXT,
      last_message_sender_id TEXT,
      target_user_id TEXT
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      local_id TEXT UNIQUE,
      chat_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      content TEXT,
      attachment_json TEXT,
      created_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'sent'
    );

    CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);
    CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
    CREATE INDEX IF NOT EXISTS idx_chats_updated_at ON chats(updated_at);
  `);

  return _db;
}

export function getNativeDb(): AppDatabase {
  if (!_db) throw new Error('Database not initialized');
  return _db;
}