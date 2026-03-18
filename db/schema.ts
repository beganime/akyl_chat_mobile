import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),           // UUID строка
  username: text('username').notNull(),
  name: text('name').notNull(),
  avatar_url: text('avatar_url'),
  is_online: integer('is_online', { mode: 'boolean' }).default(false),
  last_seen: text('last_seen'),
});

export const chats = sqliteTable('chats', {
  id: text('id').primaryKey(),           // UUID строка
  type: text('type').notNull().default('dialog'),
  name: text('name'),
  avatar_url: text('avatar_url'),
  unread_count: integer('unread_count').default(0),
  updated_at: text('updated_at').notNull(),
  last_message_id: text('last_message_id'),          // UUID строка
  last_message_content: text('last_message_content'),
  last_message_created_at: text('last_message_created_at'),
  last_message_sender_id: text('last_message_sender_id'),  // UUID строка
  target_user_id: text('target_user_id'),            // UUID строка
});

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),           // UUID строка
  local_id: text('local_id').unique(),
  chat_id: text('chat_id').notNull(),    // UUID строка
  sender_id: text('sender_id').notNull(), // UUID строка
  content: text('content'),
  attachment_json: text('attachment_json'),
  created_at: text('created_at').notNull(),
  status: text('status').notNull().default('sent'),
});