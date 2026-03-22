// app/main/GroupInfoScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { chatsApi } from '../../services/api/chats';
import { useAuthStore } from '../../store/authStore';
import { Chat, User } from '../../types';
import Avatar from '../../components/common/Avatar';
import AvatarPicker from '../../components/common/AvatarPicker';
import { useColors } from '../../store/themeStore';
import { showApiError } from '../../utils/errorHandler';
import { toast } from '../../services/toast';
import { storageService } from '../../services/storage';
import { useMediaPicker } from '../../hooks/useMediaPicker';
import {
  LogoutIcon, TrashIcon, UserIcon, PlusIcon, CloseIcon,
} from '../../components/common/Icons';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList>;
  route: RouteProp<MainStackParamList, 'GroupInfo'>;
};

export default function GroupInfoScreen({ navigation, route }: Props) {
  const { chatId } = route.params;
  const { user: me } = useAuthStore();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { pickFromLibrary } = useMediaPicker();

  const [chat, setChat] = useState<Chat | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    loadInfo();
  }, [chatId]);

  const loadInfo = async () => {
    setLoading(true);
    try {
      const [chatData, membersData] = await Promise.all([
        chatsApi.getChatById(chatId),
        chatsApi.getMembers(chatId),
      ]);
      setChat(chatData);
      setMembers(membersData);
    } catch (e) {
      showApiError(e, 'Не удалось загрузить информацию');
    } finally {
      setLoading(false);
    }
  };

  const handlePickAvatar = async () => {
    const media = await pickFromLibrary('image');
    if (!media) return;
    setIsUploadingAvatar(true);
    try {
      const url = await storageService.uploadAvatar(media.uri, media.filename);
      await chatsApi.updateGroup(chatId, { avatar_url: url });
      setChat(prev => prev ? { ...prev, avatar_url: url } : prev);
      toast.success('Фото группы обновлено');
    } catch {
      toast.error('Не удалось обновить фото');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleRemoveMember = (user: User) => {
    Alert.alert(
      'Удалить участника',
      `Удалить ${user.name ?? user.username} из группы?`,
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Удалить',
          style: 'destructive',
          onPress: async () => {
            try {
              await chatsApi.removeMember(chatId, user.id);
              setMembers(prev => prev.filter(m => m.id !== user.id));
              toast.success('Участник удалён');
            } catch (e) {
              showApiError(e, 'Не удалось удалить участника');
            }
          },
        },
      ],
    );
  };

  const handleLeaveGroup = () => {
    Alert.alert(
      'Выйти из группы',
      'Вы уверены? Вы не сможете читать новые сообщения.',
      [
        { text: 'Отмена', style: 'cancel' },
        {
          text: 'Выйти',
          style: 'destructive',
          onPress: async () => {
            try {
              await chatsApi.leaveGroup(chatId);
              toast.success('Вы вышли из группы');
              navigation.popToTop();
            } catch (e) {
              showApiError(e, 'Не удалось выйти из группы');
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bg }]}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}
    >
      {/* Group avatar + name */}
      <View style={styles.topSection}>
        <AvatarPicker
          uri={chat?.avatar_url}
          name={chat?.name ?? 'G'}
          size={88}
          isUploading={isUploadingAvatar}
          onPress={handlePickAvatar}
        />
        <Text style={[styles.groupName, { color: colors.textPrimary }]}>
          {chat?.name ?? 'Группа'}
        </Text>
        <Text style={[styles.memberCount, { color: colors.textMuted }]}>
          {members.length} участников
        </Text>
      </View>

      {/* Members */}
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
        УЧАСТНИКИ · {members.length}
      </Text>
      <View style={[styles.membersCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {members.map((member, i) => {
          const isMe = member.id === me?.id;
          return (
            <View
              key={member.id}
              style={[
                styles.memberRow,
                { borderBottomColor: colors.separator },
                i === members.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              {/* Online indicator */}
              <View style={styles.avatarWrap}>
                <Avatar uri={member.avatar_url} name={member.name} size={44} />
                {member.is_online && (
                  <View style={[styles.onlineDot, { backgroundColor: colors.online, borderColor: colors.bg }]} />
                )}
              </View>
              <View style={styles.memberTexts}>
                <View style={styles.memberNameRow}>
                  <Text style={[styles.memberName, { color: colors.textPrimary }]}>
                    {member.name ?? member.username}
                    {isMe ? ' (Вы)' : ''}
                  </Text>
                </View>
                <Text style={[styles.memberHandle, { color: colors.textMuted }]}>
                  @{member.username}
                </Text>
              </View>
              {/* Удалить (только не себя) */}
              {!isMe && (
                <TouchableOpacity
                  onPress={() => handleRemoveMember(member)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[styles.removeBtn, { backgroundColor: 'rgba(231,76,60,0.1)' }]}
                >
                  <CloseIcon size={14} color={colors.error} />
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      {/* Actions */}
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>ДЕЙСТВИЯ</Text>
      <View style={[styles.actionsCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.actionRow, { borderBottomColor: colors.separator }]}
          onPress={handleLeaveGroup}
        >
          <View style={[styles.actionIcon, { backgroundColor: 'rgba(231,76,60,0.1)' }]}>
            <LogoutIcon size={18} color={colors.error} />
          </View>
          <Text style={[styles.actionLabel, { color: colors.error }]}>Выйти из группы</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {},

  topSection: { alignItems: 'center', paddingVertical: 28, gap: 8 },
  groupName: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  memberCount: { fontSize: 14 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', letterSpacing: 1.2,
    marginLeft: 20, marginTop: 20, marginBottom: 8,
  },

  membersCard: {
    marginHorizontal: 16, borderRadius: 18, borderWidth: 1, overflow: 'hidden',
  },
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 12,
  },
  avatarWrap: { position: 'relative' },
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: 12, height: 12, borderRadius: 6, borderWidth: 2,
  },
  memberTexts: { flex: 1 },
  memberNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberName: { fontSize: 15, fontWeight: '600' },
  memberHandle: { fontSize: 12, marginTop: 1 },
  removeBtn: {
    width: 28, height: 28, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },

  actionsCard: {
    marginHorizontal: 16, borderRadius: 18, borderWidth: 1, overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth, gap: 14,
  },
  actionIcon: {
    width: 36, height: 36, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  actionLabel: { fontSize: 16, fontWeight: '500' },
});