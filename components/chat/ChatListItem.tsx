import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { Chat } from '../../types';
import Avatar from '../common/Avatar';
import { formatChatTime } from '../../utils/time';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../constants/theme';
import { DoubleCheckIcon } from '../common/Icons';

const IS_WEB = Platform.OS === 'web';
interface Props { chat: Chat; onPress: () => void; }

export default function ChatListItem({ chat, onPress }: Props) {
  const { user } = useAuthStore();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.97, tension: 300, friction: 10, useNativeDriver: !IS_WEB }).start();

  const handlePressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, tension: 300, friction: 10, useNativeDriver: !IS_WEB }).start();

  const otherMember = chat.members?.find(m => m.id !== user?.id);
  const displayName = chat.type === 'dialog'
    ? otherMember?.name ?? chat.name ?? 'Диалог'
    : chat.name ?? 'Группа';
  const displayAvatar = chat.type === 'dialog' ? otherMember?.avatar_url : chat.avatar_url;
  const isOnline = chat.type === 'dialog' ? (otherMember?.is_online ?? false) : false;
  const lastMsgText = chat.last_message?.text ?? chat.last_message?.content ?? (chat.last_message?.attachment ? 'Вложение' : '');
  const time = chat.last_message?.created_at ? formatChatTime(chat.last_message.created_at) : '';
  const isOwnLastMsg = chat.last_message?.sender_id === user?.id;
  const hasUnread = chat.unread_count > 0;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={styles.container}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Avatar uri={displayAvatar} name={displayName} size={52} showOnline={chat.type === 'dialog'} isOnline={isOnline} />
        <View style={styles.body}>
          <View style={styles.topRow}>
            <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
            <Text style={[styles.time, hasUnread && styles.timeUnread]}>{time}</Text>
          </View>
          <View style={styles.bottomRow}>
            <View style={styles.msgPreview}>
              {isOwnLastMsg && chat.last_message && (
                <View style={{ marginRight: 4 }}><DoubleCheckIcon size={13} color={colors.textMuted} /></View>
              )}
              <Text style={[styles.lastMsg, hasUnread && styles.lastMsgUnread]} numberOfLines={1}>
                {lastMsgText || 'Нет сообщений'}
              </Text>
            </View>
            {hasUnread && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{chat.unread_count > 99 ? '99+' : chat.unread_count}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, gap: 12,
  },
  body: { flex: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontSize: 16, fontWeight: '600', color: colors.textPrimary, flex: 1, marginRight: 8 },
  time: { fontSize: 12, color: colors.textMuted },
  timeUnread: { color: colors.primary, fontWeight: '600' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  msgPreview: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: 8 },
  lastMsg: { fontSize: 14, color: colors.textSecondary, flex: 1 },
  lastMsgUnread: { color: colors.textPrimary, fontWeight: '500' },
  badge: {
    backgroundColor: colors.primary, borderRadius: 10,
    minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});