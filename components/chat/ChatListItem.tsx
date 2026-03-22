// components/chat/ChatListItem.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Chat } from '../../types';
import Avatar from '../common/Avatar';
import { formatChatTime } from '../../utils/time';
import { useAuthStore } from '../../store/authStore';
import { useColors } from '../../store/themeStore';

interface Props {
  chat: Chat;
  onPress: () => void;
}

export default function ChatListItem({ chat, onPress }: Props) {
  const { user } = useAuthStore();
  const colors = useColors();

  const displayName =
    chat.type === 'dialog'
      ? chat.members?.find((m) => m.id !== user?.id)?.name ?? chat.name ?? 'Диалог'
      : chat.name ?? 'Группа';

  const displayAvatar =
    chat.type === 'dialog'
      ? chat.members?.find((m) => m.id !== user?.id)?.avatar_url
      : chat.avatar_url;

  const lastMsgText =
    chat.last_message?.text ??
    chat.last_message?.content ??
    (chat.last_message?.attachment ? '📎 Вложение' : '');

  const time = chat.last_message?.created_at
    ? formatChatTime(chat.last_message.created_at)
    : '';

  const isOwnLastMsg = chat.last_message?.sender_id === user?.id;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.bgCard }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Avatar uri={displayAvatar} name={displayName} size={52} />
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={[styles.time, { color: colors.textMuted }]}>{time}</Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={[styles.lastMsg, { color: colors.textSecondary }]} numberOfLines={1}>
            {isOwnLastMsg ? 'Вы: ' : ''}{lastMsgText}
          </Text>
          {chat.unread_count > 0 && (
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={styles.badgeText}>
                {chat.unread_count > 99 ? '99+' : chat.unread_count}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  body: { flex: 1, marginLeft: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  name: { fontSize: 16, fontWeight: '600', flex: 1, marginRight: 8 },
  time: { fontSize: 13 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lastMsg: { fontSize: 14, flex: 1, marginRight: 8 },
  badge: {
    borderRadius: 10, minWidth: 20, height: 20,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});