import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Chat } from '../../types';
import Avatar from '../common/Avatar';
import { formatChatTime } from '../../utils/time';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../constants/theme';

interface Props {
  chat: Chat;
  onPress: () => void;
}

export default function ChatListItem({ chat, onPress }: Props) {
  const { user } = useAuthStore();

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
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <Avatar uri={displayAvatar} name={displayName} size={52} />
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
          <Text style={styles.time}>{time}</Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={styles.lastMsg} numberOfLines={1}>
            {isOwnLastMsg ? 'Вы: ' : ''}{lastMsgText}
          </Text>
          {chat.unread_count > 0 && (
            <View style={styles.badge}>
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
  container: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: colors.bgCard,
  },
  body: { flex: 1, marginLeft: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  name: { fontSize: 16, fontWeight: '600', color: colors.textPrimary, flex: 1, marginRight: 8 },
  time: { fontSize: 13, color: colors.textMuted },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lastMsg: { fontSize: 14, color: colors.textSecondary, flex: 1, marginRight: 8 },
  badge: {
    backgroundColor: colors.primary, borderRadius: 10,
    minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});