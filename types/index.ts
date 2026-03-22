// types/index.ts

export interface User {
  id: string;
  username: string;
  name: string;
  avatar_url?: string;
  is_bot?: boolean;
  is_online?: boolean;
  last_seen?: string;
}

export interface Attachment {
  type: 'image' | 'video' | 'file';
  url: string;
  filename?: string;
  size?: number;
  thumbnail_url?: string;
}

export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Message {
  id: string;
  local_id?: string;
  chat_id: string;
  sender_id: string;
  text?: string;
  content?: string;
  attachment?: Attachment;
  created_at: string;
  status: MessageStatus;
  sender?: User;
}

export interface Chat {
  id: string;
  type: 'dialog' | 'group';
  name?: string;
  avatar_url?: string;
  last_message?: Message;
  unread_count: number;
  updated_at: string;
  members?: User[];
  target_user?: User;
}

export interface AuthTokens {
  access_token: string;
  token_type: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  skip: number;
  limit: number;
}

// ── WebSocket types ──────────────────────────────────────────────────────────

export type WSOutgoingAction = 'send_message';
export type WSIncomingAction = 'new_message' | 'message_ack' | 'user_online' | 'user_offline';

export interface WSSendMessage {
  action: 'send_message';
  local_id: string;
  chat_id: string;
  text?: string;
  attachment?: Attachment;
}

// Нормализованный входящий ивент нового сообщения
export interface WSNewMessage {
  action: 'new_message';
  message: Message;
}

export interface WSMessageAck {
  action: 'message_ack';
  local_id: string;
  server_msg_id: string;
  created_at: string;
}

// Сырой payload с сервера — может иметь разную структуру
export interface WSRawPayload {
  action: string;
  // Flat-структура (старый формат)
  message_id?: string;
  chat_id?: string;
  sender_id?: string;
  text?: string;
  created_at?: string;
  attachment?: Attachment;
  local_id?: string;
  server_msg_id?: string;
  // Вложенная структура (новый формат)
  message?: Partial<Message>;
  // Для online/offline
  user_id?: string;
  [key: string]: unknown;
}