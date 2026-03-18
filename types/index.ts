export interface User {
  id: string;           // UUID строка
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
  id: string;           // UUID строка
  local_id?: string;
  chat_id: string;      // UUID строка
  sender_id: string;    // UUID строка
  text?: string;        // сервер использует "text", не "content"
  content?: string;     // оставляем для совместимости локально
  attachment?: Attachment;
  created_at: string;
  status: MessageStatus;
  sender?: User;
}

export interface Chat {
  id: string;           // UUID строка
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

export type WSOutgoingAction = 'send_message';
export type WSIncomingAction = 'new_message' | 'message_ack' | 'user_online' | 'user_offline';

export interface WSSendMessage {
  action: 'send_message';
  local_id: string;
  chat_id: string;
  text?: string;
  attachment?: Attachment;
}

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