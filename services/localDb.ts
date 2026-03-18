import { Platform } from 'react-native';
import { Chat, Message, User } from '../types';

// Заглушка для веба — все методы возвращают пустые данные
const webStub = {
  getChats: (): Chat[] => [],
  saveChats: (_: Chat[]): void => {},
  getMessages: (_chatId: string, _limit?: number): Message[] => [],
  saveMessages: (_: Message[]): void => {},
  saveMessage: (_: Message): void => {},
  updateMessageStatus: (_l: string, _s: string, _st: string): void => {},
  saveUser: (_: User): void => {},
  getUserById: (_: string): User | null => null,
};

// Ленивая загрузка нативной реализации
let _nativeImpl: typeof webStub | null = null;

async function getNativeImpl() {
  if (_nativeImpl) return _nativeImpl;
  const { getNativeDb } = await import('../db/database');
  const { eq, desc, and, lt } = await import('drizzle-orm');
  const { chats, messages, users } = await import('../db/schema');
  const { Chat, Message, User, Attachment } = await import('../types') as any;

  const db = getNativeDb();

  _nativeImpl = {
    getChats: (): Chat[] => {
      try {
        const rows = db.select().from(chats).orderBy(desc(chats.updated_at)).all();
        return rows.map((row: any) => ({
          id: row.id,
          type: row.type as 'dialog' | 'group',
          name: row.name ?? undefined,
          avatar_url: row.avatar_url ?? undefined,
          unread_count: row.unread_count ?? 0,
          updated_at: row.updated_at,
          last_message: row.last_message_id ? {
            id: row.last_message_id,
            chat_id: row.id,
            sender_id: row.last_message_sender_id ?? '',
            text: row.last_message_content ?? undefined,
            content: row.last_message_content ?? undefined,
            created_at: row.last_message_created_at ?? '',
            status: 'sent' as const,
          } : undefined,
        }));
      } catch { return []; }
    },

    saveChats: (chatList: Chat[]): void => {
      for (const chat of chatList) {
        try {
          const lastMsgText = chat.last_message?.text ?? chat.last_message?.content ?? null;
          db.insert(chats).values({
            id: chat.id, type: chat.type,
            name: chat.name ?? null, avatar_url: chat.avatar_url ?? null,
            unread_count: chat.unread_count, updated_at: chat.updated_at,
            last_message_id: chat.last_message?.id ?? null,
            last_message_content: lastMsgText,
            last_message_created_at: chat.last_message?.created_at ?? null,
            last_message_sender_id: chat.last_message?.sender_id ?? null,
            target_user_id: chat.target_user?.id ?? null,
          }).onConflictDoUpdate({
            target: chats.id,
            set: {
              name: chat.name ?? null, avatar_url: chat.avatar_url ?? null,
              unread_count: chat.unread_count, updated_at: chat.updated_at,
              last_message_id: chat.last_message?.id ?? null,
              last_message_content: lastMsgText,
              last_message_created_at: chat.last_message?.created_at ?? null,
              last_message_sender_id: chat.last_message?.sender_id ?? null,
            },
          }).run();
        } catch {}
      }
    },

    getMessages: (chatId: string, limit = 30, beforeDate?: string): Message[] => {
      try {
        const rows = db.select().from(messages).where(
          beforeDate
            ? and(eq(messages.chat_id, chatId), lt(messages.created_at, beforeDate))
            : eq(messages.chat_id, chatId)
        ).orderBy(desc(messages.created_at)).limit(limit).all();

        return rows.map((row: any) => {
          let attachment: any;
          if (row.attachment_json) {
            try { attachment = JSON.parse(row.attachment_json); } catch {}
          }
          return {
            id: row.id, local_id: row.local_id ?? undefined,
            chat_id: row.chat_id, sender_id: row.sender_id,
            text: row.content ?? undefined, content: row.content ?? undefined,
            attachment, created_at: row.created_at,
            status: row.status as Message['status'],
          };
        }).reverse();
      } catch { return []; }
    },

    saveMessages: (msgs: Message[]): void => {
      for (const msg of msgs) {
        if (msg.id === '-1' || msg.id?.startsWith('__optimistic__')) continue;
        try {
          db.insert(messages).values({
            id: msg.id, local_id: msg.local_id ?? null,
            chat_id: msg.chat_id, sender_id: msg.sender_id,
            content: msg.text ?? msg.content ?? null,
            attachment_json: msg.attachment ? JSON.stringify(msg.attachment) : null,
            created_at: msg.created_at, status: msg.status,
          }).onConflictDoUpdate({
            target: messages.id,
            set: { status: msg.status },
          }).run();
        } catch {}
      }
    },

    saveMessage: (msg: Message): void => {
      if (msg.id === '-1' || msg.id?.startsWith('__optimistic__')) return;
      try {
        db.insert(messages).values({
          id: msg.id, local_id: msg.local_id ?? null,
          chat_id: msg.chat_id, sender_id: msg.sender_id,
          content: msg.text ?? msg.content ?? null,
          attachment_json: msg.attachment ? JSON.stringify(msg.attachment) : null,
          created_at: msg.created_at, status: msg.status,
        }).onConflictDoUpdate({
          target: messages.id,
          set: { status: msg.status, local_id: msg.local_id ?? null },
        }).run();
      } catch {}
    },

    updateMessageStatus: (localId: string, serverId: string, status: string): void => {
      try {
        db.update(messages).set({ id: serverId, status })
          .where(eq(messages.local_id, localId)).run();
      } catch {}
    },

    saveUser: (user: User): void => {
      try {
        db.insert(users).values({
          id: user.id, username: user.username, name: user.name,
          avatar_url: user.avatar_url ?? null,
          is_online: user.is_online ?? false, last_seen: user.last_seen ?? null,
        }).onConflictDoUpdate({
          target: users.id,
          set: {
            name: user.name, avatar_url: user.avatar_url ?? null,
            is_online: user.is_online ?? false, last_seen: user.last_seen ?? null,
          },
        }).run();
      } catch {}
    },

    getUserById: (userId: string): User | null => {
      try {
        const row = db.select().from(users).where(eq(users.id, userId)).get();
        if (!row) return null;
        return {
          id: row.id, username: row.username, name: row.name,
          avatar_url: row.avatar_url ?? undefined,
          is_online: row.is_online ?? false, last_seen: row.last_seen ?? undefined,
        };
      } catch { return null; }
    },
  };

  return _nativeImpl;
}

// Синхронная обёртка — для веба возвращает заглушку сразу
// Для нативного — использует уже инициализированную реализацию
class LocalDbProxy {
  private get impl() {
    if (Platform.OS === 'web') return webStub;
    if (_nativeImpl) return _nativeImpl;
    // Если нативная БД ещё не готова — возвращаем заглушку
    return webStub;
  }

  getChats = () => this.impl.getChats();
  saveChats = (c: Chat[]) => this.impl.saveChats(c);
  getMessages = (id: string, limit?: number, before?: string) =>
    this.impl.getMessages(id, limit, before);
  saveMessages = (m: Message[]) => this.impl.saveMessages(m);
  saveMessage = (m: Message) => this.impl.saveMessage(m);
  updateMessageStatus = (l: string, s: string, st: string) =>
    this.impl.updateMessageStatus(l, s, st);
  saveUser = (u: User) => this.impl.saveUser(u);
  getUserById = (id: string) => this.impl.getUserById(id);
}

export const localDb = new LocalDbProxy();

// Вызывается из App.tsx — инициализирует нативную БД
export async function initLocalDb(): Promise<void> {
  if (Platform.OS === 'web') return;
  await getNativeImpl();
}